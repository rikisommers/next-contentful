import { describe, expect, it } from 'vitest';
import { groupByTag, tagPath, tagSlug } from '../../lib/tags';
import { buildSitemap } from '../../lib/seo-feeds';

describe('tagSlug', () => {
  it('makes readable, URL-safe slugs', () => {
    expect(tagSlug('Design Systems')).toBe('design-systems');
    expect(tagSlug('  UX / Research ')).toBe('ux-research');
    expect(tagSlug('Café C++')).toBe('cafe-c');
    expect(tagSlug('***')).toBe('');
    expect(tagPath('Web Components')).toBe('/tags/web-components');
  });
});

describe('groupByTag', () => {
  it('merges spellings, counts each item once per tag and sorts by use then name', () => {
    const groups = groupByTag([
      { id: 1, tags: ['React', 'Design Systems', 'design systems'] },
      { id: 2, tags: ['design systems', null, '  '] },
      { id: 3, tags: ['Angular'] },
      { id: 4, tags: null },
    ]);
    expect(groups.map((g) => [g.tag, g.slug, g.items.map((i) => i.id)])).toEqual([
      ['Design Systems', 'design-systems', [1, 2]],
      ['Angular', 'angular', [3]],
      ['React', 'react', [1]],
    ]);
  });
});

describe('sitemap tag pages', () => {
  const article = (slug: string, skills: string[], extra = {}) => ({
    slug,
    title: slug,
    subtitle: null,
    skills,
    publishedAt: '2026-12-01T00:00:00Z',
    firstPublishedAt: null,
    blockCount: 3,
    ...extra,
  });

  it('lists /tags and a page per tag of listed, public articles', () => {
    const xml = buildSitemap([], [
      article('a', ['Design Systems']),
      article('b', ['Design Systems', 'Motion'], { publishedAt: '2026-12-05T00:00:00Z' }),
      article('secret', ['NDA only'], { protected: true }),
    ]);
    expect(xml).toContain('/tags</loc><lastmod>2026-12-05');
    expect(xml).toContain('/tags/design-systems</loc><lastmod>2026-12-05');
    expect(xml).toContain('/tags/motion<');
    expect(xml).not.toContain('nda-only');
  });

  it('adds no tag pages when no article has tags', () => {
    expect(buildSitemap([], [article('a', [])])).not.toContain('/tags');
  });
});
