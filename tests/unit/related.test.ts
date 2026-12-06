import { describe, expect, it } from 'vitest';
import { pickRelated } from '../../lib/related';

// Newest first, as getTaggedArticles returns them.
const candidates = [
  { slug: 'newest', tags: ['Motion'] },
  { slug: 'tokens', tags: ['Design Systems', 'Design tokens'] },
  { slug: 'ds-docs', tags: ['design systems', 'Design Tokens', 'Figma'] },
  { slug: 'music', tags: ['Lua'] },
  { slug: 'current', tags: ['Design Systems'] },
];
const current = { slug: 'current', tags: ['Design Systems', 'Design tokens', 'Motion'] };

describe('pickRelated', () => {
  it('ranks by shared tags (ignoring spelling), newest first among equals, never the article itself', () => {
    expect(pickRelated(current, [], candidates).map((a) => a.slug)).toEqual(['tokens', 'ds-docs', 'newest']);
  });

  it('puts Contentful picks first, in editor order, then fills from shared tags', () => {
    expect(pickRelated(current, ['music', 'ds-docs'], candidates).map((a) => a.slug)).toEqual(['music', 'ds-docs', 'tokens']);
  });

  it('skips picks that are not listed (protected, unpublished, other site), duplicates and itself', () => {
    expect(pickRelated(current, ['secret', 'current', 'music', 'music'], candidates, 2).map((a) => a.slug)).toEqual(['music', 'tokens']);
  });

  it('returns nothing when no tags are shared and nothing was picked', () => {
    expect(pickRelated({ slug: 'x', tags: ['Unrelated'] }, [], candidates)).toEqual([]);
    expect(pickRelated({ slug: 'x', tags: null }, [], candidates)).toEqual([]);
  });
});
