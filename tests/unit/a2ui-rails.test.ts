import { describe, expect, it } from 'vitest';
import { ANSWER_SHAPES, BLOCK_RULES, CHAT_BLOCKS, SHAPE_NAMES, answerRules, enforceShape } from '../../lib/a2ui/rules';
import { COMPONENTS } from '../../lib/a2ui/catalog';
import { buildKnowledge, excerpt, questionTurn, retrieve, type KnowledgeItem } from '../../lib/a2ui/knowledge';
import { buildProfile } from '../../lib/profile';
import type { DocNode } from '../../lib/article-content';

describe('answer rails (lib/a2ui/rules.ts)', () => {
  it('gives every chat block a rule, and every shape only chat blocks', () => {
    for (const name of CHAT_BLOCKS) expect(COMPONENTS).toHaveProperty(name);
    for (const name of SHAPE_NAMES) for (const b of ANSWER_SHAPES[name].blocks) expect(BLOCK_RULES).toHaveProperty(b);
  });

  it('writes the rules as a map: one row per shape and one line per block', () => {
    const rules = answerRules();
    for (const name of SHAPE_NAMES) expect(rules).toContain(`| ${name} |`);
    for (const name of CHAT_BLOCKS) expect(rules).toContain(`- ${name}:`);
    expect(rules.length).toBeLessThan(4000);
  });

  it('holds an answer to its shape', () => {
    const { answer, dropped } = enforceShape({
      shape: 'work',
      blocks: [
        { component: 'Article', markdown: 'a' },
        { component: 'Intro', overview: 'x' },
        { component: 'CaseStudies', slugs: ['a'] },
        { component: 'Quote', text: 'q' },
        { component: 'Quote', text: 'q2' },
      ],
    });
    expect(answer.blocks.map((b) => b.component)).toEqual(['Article', 'CaseStudies', 'Quote']);
    expect(dropped).toHaveLength(2);
  });

  it('keeps one Article when the content has no answer', () => {
    const { answer } = enforceShape({ shape: 'none', blocks: [{ component: 'Article', markdown: 'a' }, { component: 'Article', markdown: 'b' }, { component: 'CaseStudies', slugs: [] }] });
    expect(answer.blocks).toEqual([{ component: 'Article', markdown: 'a' }]);
  });
});

const doc = (text: string, image?: string): DocNode[] =>
  [{ type: 'paragraph', inlines: [{ text }] }, ...(image ? [{ type: 'image', url: image, alt: 'Shot' }] : [])] as unknown as DocNode[];

const item = (slug: string, title: string, skills: string[], published: string, text = ''): KnowledgeItem => ({
  slug, title, subtitle: '', client: '', skills, published, markdown: text, text,
});

describe('knowledge (lib/a2ui/knowledge.ts)', () => {
  const items = [
    item('tokens', 'Design tokens pipeline', ['Design tokens'], '2024-03-01', 'Tokens for three products.'),
    item('dashboards', 'Network dashboards', ['Data visualisation'], '2025-06-01', 'Dense charts for operators.'),
    item('motion', 'Angular motion', ['Angular'], '2026-02-01', 'A motion directive.'),
  ];

  it('indexes the owner and one line per listed case study', () => {
    const profile = buildProfile({ sitetitle: 'Sam Example', jobTitle: 'Engineer', summary: 'Builds things.' } as never, null);
    const articles = [
      { slug: 'tokens', title: 'Design tokens', subtitle: 'A pipeline.', skills: ['Design tokens'], publishedAt: '2024-03-01', firstPublishedAt: null },
      { slug: 'secret', title: 'Secret', subtitle: null, publishedAt: null, firstPublishedAt: null, protected: true },
    ];
    const k = buildKnowledge(profile, articles, { tokens: doc('Tokens.'), secret: doc('Hidden.') });
    expect(k.index).toContain('- tokens: Design tokens — A pipeline. Skills: Design tokens. 2024-03-01');
    expect(k.index).not.toContain('secret');
    expect(k.items.map((i) => i.slug)).toEqual(['tokens']);
  });

  it('retrieves by meaning words, the newest for recent questions, and nothing for no match', () => {
    expect(retrieve('What design tokens work is there?', items, 2).map((i) => i.slug)).toEqual(['tokens']);
    expect(retrieve('Which charts for network operators?', items, 2)[0].slug).toBe('dashboards');
    expect(retrieve('Summarise a recent project', items, 4).map((i) => i.slug)).toEqual(['motion', 'dashboards']);
    expect(retrieve("What's the weather like?", items, 2)).toEqual([]);
  });

  it('cuts excerpts but keeps their images, and puts the question last', () => {
    const long = item('x', 'X', [], '2026-01-01', `${'word '.repeat(800)}\n\n![Shot](https://images.ctfassets.net/s/a/shot.png)`);
    const text = excerpt(long, 200);
    expect(text.length).toBeLessThan(400);
    expect(text).toContain('![Shot](https://images.ctfassets.net/s/a/shot.png)');
    const turn = questionTurn('Why?', [long]);
    expect(turn.trim().endsWith('Question: Why?')).toBe(true);
  });
});
