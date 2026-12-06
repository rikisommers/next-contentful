import { describe, expect, it } from 'vitest';
import { normalize, searchEntries, type SearchEntry } from '../../lib/search-match';
import { buildSearchIndex, docText, MAX_TEXT } from '../../lib/search-index';

const entries: SearchEntry[] = [
  { kind: 'page', title: 'Work', url: '/work' },
  { kind: 'article', title: 'Design Systems', url: '/articles/ds', subtitle: 'Sharing a library', tags: ['Figma'], text: 'Tokens and components for Angular.' },
  { kind: 'article', title: 'Angular Motion', url: '/articles/motion', subtitle: 'Animation directive', tags: ['Angular', 'Motion'] },
  { kind: 'article', title: 'Renoise sequencer', url: '/articles/renoise', text: 'Written in Lua for a tracker. Design of the grid.' },
  { kind: 'topic', title: 'Angular', url: '/tags/angular', subtitle: '2 pieces of work' },
];
const urls = (q: string) => searchEntries(entries, q).map((e) => e.url);

describe('normalize', () => {
  it('lowercases, drops accents and punctuation, keeps C++ and .js', () => {
    expect(normalize('Café — Next.js & C++!')).toBe('cafe next.js c++');
  });
});

describe('searchEntries', () => {
  it('ranks title matches above topics, summary and body text', () => {
    expect(urls('angular')).toEqual(['/articles/motion', '/tags/angular', '/articles/ds']);
    expect(urls('design')[0]).toBe('/articles/ds');
  });

  it('needs every word to match somewhere, in any field', () => {
    expect(urls('angular tokens')).toEqual(['/articles/ds']);
    expect(urls('lua grid')).toEqual(['/articles/renoise']);
    expect(urls('angular lua')).toEqual([]);
  });

  it('matches the start of words and ignores case and accents', () => {
    expect(urls('ANIM')).toEqual(['/articles/motion']);
    expect(urls('séquencer')).toEqual(['/articles/renoise']);
  });

  it('lists pages, then work, then topics for an empty query', () => {
    expect(searchEntries(entries, '  ').map((e) => e.kind)).toEqual(['page', 'article', 'article', 'article', 'topic']);
  });
});

describe('buildSearchIndex', () => {
  const article = (slug: string, extra = {}) => ({
    slug,
    title: `**${slug}**`,
    subtitle: 'Summary',
    skills: ['Design Systems', 'design systems'],
    publishedAt: null,
    firstPublishedAt: null,
    blockCount: 2,
    ...extra,
  });

  it('indexes pages, listed public articles with body text, and topics', () => {
    const index = buildSearchIndex(
      [{ slug: 'home', title: 'Home', updatedAt: null }, { slug: 'work', title: null, updatedAt: null }],
      [article('a'), article('secret', { protected: true }), article('empty', { blockCount: 0 })],
      { a: [{ type: 'heading', level: 2, text: 'Why' }, { type: 'paragraph', inlines: [{ text: 'Long '.repeat(2000) }] }, { type: 'code', language: 'js', code: 'x()' }] }
    );
    expect(index.entries.map((e) => `${e.kind} ${e.title} ${e.url}`)).toEqual([
      'page Home /',
      'page work /work',
      'article a /articles/a',
      'topic Design Systems /tags/design-systems',
    ]);
    const a = index.entries[2];
    expect(a.text!.startsWith('Why Long')).toBe(true);
    expect(a.text!.length).toBeLessThanOrEqual(MAX_TEXT + 1);
    expect(a.text).not.toContain('x()');
    expect(index.entries[3].subtitle).toBe('1 piece of work');
  });

  it('reads quotes, facts, lists and captions as text', () => {
    expect(
      docText([
        { type: 'facts', rows: [['Role', 'Lead']] },
        { type: 'list', ordered: false, items: [[{ text: 'One' }], [{ text: 'Two' }]] },
        { type: 'quote', inlines: [{ text: 'Great' }], cite: 'Sam' },
        { type: 'image', url: 'u', alt: 'A diagram', caption: 'Token tiers' },
      ])
    ).toBe('Role: Lead One. Two Great Sam A diagram Token tiers');
  });
});
