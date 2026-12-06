/**
 * Related articles for the end of a case study: the ones picked in Contentful's `related` field
 * first, then the case studies sharing the most tags, newest first among equals.
 *
 * Candidates are the listed, unprotected case studies (`getTaggedArticles`), so a manual pick that
 * is protected, unpublished or for another site is skipped rather than linked.
 */
import type { ArticleSummary } from './blocks/types';
import { tagSlug } from './tags';

const slugsOf = (tags?: (string | null)[] | null) => new Set((tags ?? []).map((t) => (t ? tagSlug(t) : '')).filter(Boolean));

/**
 * @param current the article being shown (its slug and tags)
 * @param picked slugs from the `related` field, in editor order
 * @param candidates listed articles, newest first
 */
export function pickRelated(
  current: { slug: string; tags?: (string | null)[] | null },
  picked: string[],
  candidates: ArticleSummary[],
  limit = 3
): ArticleSummary[] {
  const bySlug = new Map(candidates.filter((a) => a.slug && a.slug !== current.slug).map((a) => [a.slug!, a]));
  const chosen: ArticleSummary[] = [];
  for (const slug of picked) {
    const article = bySlug.get(slug);
    if (article && !chosen.includes(article)) chosen.push(article);
  }

  const own = slugsOf(current.tags);
  const scored = [...bySlug.values()]
    .filter((a) => !chosen.includes(a))
    .map((a, index) => ({ a, index, shared: [...slugsOf(a.tags)].filter((t) => own.has(t)).length }))
    .filter((s) => s.shared > 0)
    // Array order is newest first, so the index breaks ties in favour of newer work.
    .sort((x, y) => y.shared - x.shared || x.index - y.index);

  return [...chosen, ...scored.map((s) => s.a)].slice(0, limit);
}
