import { describe, it, expect, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { COMPONENTS } from '../../lib/a2ui/catalog';
import { CHAT_BLOCKS, SHAPE_NAMES } from '../../lib/a2ui/rules';
import type { Knowledge } from '../../lib/a2ui/knowledge';
import { AGENT_MODEL, AgentIncomplete, AgentRefusal, answerSchema, answerToMessages, askAgent, systemPrompt } from '../../lib/a2ui/agent';
import { createLimiter } from '../../lib/a2ui/limits';
import { applyMessages, type Issue } from '../../lib/a2ui/surface';
import { blocksFromA2ui } from '../../lib/blocks/from-a2ui';

const ID = 'https://example.test/a2ui/catalog.json';
const articles = { 'design-systems': { slug: 'design-systems', title: 'Design Systems' } };

/** Every node of a schema, for keyword checks. */
function* nodes(node: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(node)) for (const n of node) yield* nodes(n);
  else if (node && typeof node === 'object') {
    yield node as Record<string, unknown>;
    for (const v of Object.values(node)) yield* nodes(v);
  }
}

describe('answer schema', () => {
  const schema = answerSchema();

  it('offers the blocks a chat answer may use, every one with a rule, and asks for a shape first', () => {
    const names = ((schema.properties as never)['blocks']['items']['anyOf'] as { properties: { component: { const: string } } }[]).map(
      (b) => b.properties.component.const
    );
    expect(names.sort()).toEqual([...CHAT_BLOCKS].sort());
    for (const name of names) expect(COMPONENTS).toHaveProperty(name);
    expect(names).not.toContain('Hero');
    expect((schema.properties as never)['shape']['enum']).toEqual(SHAPE_NAMES);
    expect(schema.required).toEqual(['shape', 'blocks']);
  });

  it('uses only what structured outputs accept', () => {
    for (const n of nodes(schema)) {
      for (const key of ['$ref', 'oneOf', 'allowedParents', 'maxItems', 'minItems', 'default', 'discriminator']) expect(n).not.toHaveProperty(key);
      if (n.type === 'object') expect(n.additionalProperties).toBe(false);
    }
  });
});

describe('answerToMessages', () => {
  it('wraps blocks in a Page root that the adapter renders, keeping grounding', () => {
    const messages = answerToMessages(
      {
        blocks: [
          { component: 'Hero', title: 'Design __systems__' },
          { component: 'CaseStudies', slugs: ['design-systems', 'made-up'] },
          { component: 'Page', children: [] },
          { component: 'Image', image: { url: 'https://evil.test/x.png', alt: 'x' } },
        ],
      },
      's',
      ID
    );
    const issues: Issue[] = [];
    const blocks = blocksFromA2ui(applyMessages(messages, issues).s, { catalogId: ID, articles }, issues);
    expect(blocks.map((b) => b.type)).toEqual(['hero', 'articles']);
    expect(issues.join('\n')).toMatch(/made-up/);
    expect(issues.join('\n')).toMatch(/not a Contentful asset/);
  });

  it('survives a malformed answer', () => {
    const messages = answerToMessages({ blocks: 'nope' } as never, 's', ID);
    expect(applyMessages(messages, []).s.components.root.children).toEqual([]);
  });
});

function fakeClient(response: Partial<Anthropic.Beta.BetaMessage>) {
  const create = vi.fn().mockResolvedValue({ content: [], stop_reason: 'end_turn', ...response });
  return { client: { beta: { messages: { create } } } as unknown as Anthropic, create };
}

const knowledge: Knowledge = {
  index: 'INDEX',
  items: [
    { slug: 'design-systems', title: 'Design Systems', subtitle: 'A component library', client: '', skills: ['Design systems'], published: '2025-01-01', markdown: 'Built a library.', text: 'Built a library.' },
  ],
};

describe('askAgent', () => {
  it('caches the rails and index in the system prompt, and sends the excerpts and the question in the user turn', async () => {
    const { client, create } = fakeClient({ content: [{ type: 'text', text: '{"shape":"work","blocks":[]}' } as never], usage: { input_tokens: 900, output_tokens: 300 } as never });
    const answer = await askAgent(client, 'What design systems work?', knowledge);
    expect(answer).toMatchObject({ shape: 'work', blocks: [], usage: { input: 900, output: 300 } });
    const params = create.mock.calls[0][0];
    expect(params.model).toBe(AGENT_MODEL);
    const turn = params.messages[0].content as string;
    expect(turn).toContain('## design-systems: Design Systems');
    expect(turn.trim().endsWith('Question: What design systems work?')).toBe(true);
    expect(params.system.at(-1)).toMatchObject({ text: 'INDEX', cache_control: { type: 'ephemeral' } });
    expect(params.output_config.format.type).toBe('json_schema');
  });

  it('turns refusals and cut-off answers into typed errors', async () => {
    await expect(askAgent(fakeClient({ stop_reason: 'refusal' }).client, 'q?', knowledge)).rejects.toBeInstanceOf(AgentRefusal);
    await expect(askAgent(fakeClient({ stop_reason: 'max_tokens' }).client, 'q?', knowledge)).rejects.toBeInstanceOf(AgentIncomplete);
    await expect(askAgent(fakeClient({ content: [{ type: 'text', text: 'not json' } as never] }).client, 'q?', knowledge)).rejects.toBeInstanceOf(AgentIncomplete);
  });

  it('keeps the index out of the rules block', () => {
    const [rules, index] = systemPrompt('INDEX');
    expect(rules.text).not.toContain('INDEX');
    expect(index.text).toBe('INDEX');
  });
});

describe('limiter', () => {
  it('limits each visitor per window and everyone per day', () => {
    let t = Date.parse('2026-12-06T10:00:00Z');
    const check = createLimiter({ perVisitor: 2, windowMs: 60_000, perDay: 3 }, () => t);
    expect(check('a').ok).toBe(true);
    expect(check('a').ok).toBe(true);
    expect(check('a')).toMatchObject({ ok: false, reason: 'visitor', retryAfterSeconds: 60 });
    expect(check('b').ok).toBe(true);
    expect(check('c')).toMatchObject({ ok: false, reason: 'daily' });
    t = Date.parse('2026-12-07T00:00:01Z');
    expect(check('c').ok).toBe(true);
  });
});
