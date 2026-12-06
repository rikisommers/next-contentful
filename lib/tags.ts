/**
 * Tag pages (/tags and /tags/<slug>): URL slugs for case-study tags and grouping by tag.
 * Tags are the case study's `tags` field (skills and topics), written freely in Contentful, so
 * "Design Systems" and "design systems" share one page; the first spelling seen is shown.
 */

/** URL slug for a tag: "Design Systems" -> "design-systems". Empty for a tag with no letters or digits. */
export function tagSlug(tag: string): string {
  return tag
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const tagPath = (tag: string) => `/tags/${tagSlug(tag)}`;

export interface TagGroup<T> {
  /** Display name: the first spelling seen. */
  tag: string;
  slug: string;
  items: T[];
}

/** Items grouped by tag slug, most used first, then by name. Each item appears once per tag. */
export function groupByTag<T extends { tags?: (string | null)[] | null }>(items: T[]): TagGroup<T>[] {
  const groups = new Map<string, TagGroup<T>>();
  for (const item of items) {
    const seen = new Set<string>();
    for (const raw of item.tags ?? []) {
      const tag = raw?.trim();
      const slug = tag ? tagSlug(tag) : '';
      if (!tag || !slug || seen.has(slug)) continue;
      seen.add(slug);
      const group = groups.get(slug) ?? { tag, slug, items: [] };
      group.items.push(item);
      groups.set(slug, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length || a.tag.localeCompare(b.tag));
}
