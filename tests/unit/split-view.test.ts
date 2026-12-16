import { describe, it, expect } from 'vitest';
import { caseStudySlugOf, openSlug, pageKey, resolvePath, SPLIT_QUERY } from '../../lib/split-view';

const ORIGIN = 'https://example.com';

describe('split view', () => {
  it('finds the case study a link opens', () => {
    expect(caseStudySlugOf('/articles/design-systems', ORIGIN)).toBe('design-systems');
    expect(caseStudySlugOf('https://example.com/articles/a-b/', ORIGIN)).toBe('a-b');
    expect(caseStudySlugOf('/articles/design-systems.md', ORIGIN)).toBeNull();
    expect(caseStudySlugOf('/articles/x#process', ORIGIN)).toBeNull();
    expect(caseStudySlugOf('/articles/x/more', ORIGIN)).toBeNull();
    expect(caseStudySlugOf('/work', ORIGIN)).toBeNull();
    expect(caseStudySlugOf('https://other.com/articles/x', ORIGIN)).toBeNull();
  });

  it('reads the open slug from the query', () => {
    expect(openSlug({ [SPLIT_QUERY]: 'x' })).toBe('x');
    expect(openSlug({ [SPLIT_QUERY]: '' })).toBeNull();
    expect(openSlug({ [SPLIT_QUERY]: ['x', 'y'] })).toBeNull();
    expect(openSlug({})).toBeNull();
  });

  it('fills in the page path without the split query', () => {
    expect(resolvePath('/[slug]', { slug: 'work', [SPLIT_QUERY]: 'x' })).toBe('/work');
    expect(resolvePath('/', { [SPLIT_QUERY]: 'x', tag: 'ui' })).toBe('/?tag=ui');
    expect(resolvePath('/docs/[...path]', { path: ['a', 'b c'] })).toBe('/docs/a/b%20c');
  });

  it('keys the page by the page underneath while a case study is open', () => {
    expect(pageKey('/[slug]', { slug: 'work' }, '/work')).toBe('/work');
    expect(pageKey('/[slug]', { slug: 'work', [SPLIT_QUERY]: 'x' }, '/articles/x')).toBe('/work');
    expect(pageKey('/articles/[slug]', { slug: 'x' }, '/articles/x')).toBe('/articles/x');
  });
});
