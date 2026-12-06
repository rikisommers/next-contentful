/**
 * Builds the site search index served at /search.json: pages, listed public articles (with their
 * body text) and topics. Protected and unlisted case studies are left out, like the feeds.
 */
import type { DocNode, Inline } from './article-content';
import { listedArticles, pagePath, type ArticleDocs, type FeedArticle, type SitemapPage } from './seo-feeds';
import type { SearchEntry, SearchIndex } from './search-match';
import { groupByTag, tagPath } from './tags';
import { toPlainText } from '../components/utils/plain-text';

/** Body text kept per article: enough to find it by what it says, small enough to load quickly. */
export const MAX_TEXT = 4000;

const inlineText = (inlines: Inline[]) => inlines.map((i) => i.text).join('');

/** A document's readable text (headings, paragraphs, lists, quotes, facts, captions); code is left out. */
export function docText(doc: DocNode[]): string {
  return doc
    .map((n) => {
      switch (n.type) {
        case 'heading':
          return n.text;
        case 'paragraph':
          return inlineText(n.inlines);
        case 'list':
          return n.items.map(inlineText).join('. ');
        case 'quote':
          return [inlineText(n.inlines), n.cite].filter(Boolean).join(' ');
        case 'facts':
          return n.rows.map(([k, v]) => `${k}: ${v}`).join('. ');
        case 'image':
          return [n.alt, n.caption].filter(Boolean).join(' ');
        case 'video':
          return n.caption ?? '';
        case 'link':
          return n.text;
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`);

/** `topics: false` leaves out topic results (tag pages switched off). */
export function buildSearchIndex(pages: SitemapPage[], articles: FeedArticle[], docs: ArticleDocs, space?: string, { topics = true }: { topics?: boolean } = {}): SearchIndex {
  const listed = listedArticles(articles, space);
  const pageEntries: SearchEntry[] = pages
    .filter((p) => p.slug)
    .map((p) => ({ kind: 'page', title: toPlainText(p.title ?? '') || p.slug, url: pagePath(p.slug) }));

  const articleEntries: SearchEntry[] = listed.map((a) => {
    const entry: SearchEntry = { kind: 'article', title: toPlainText(a.title ?? '') || a.slug, url: `/articles/${a.slug}` };
    if (a.subtitle) entry.subtitle = toPlainText(a.subtitle);
    if (a.skills?.length) entry.tags = a.skills.map((s) => s.trim()).filter(Boolean);
    const text = docs[a.slug] ? docText(docs[a.slug]) : '';
    if (text) entry.text = clip(text, MAX_TEXT);
    return entry;
  });

  const topicEntries: SearchEntry[] = groupByTag(listed.map((a) => ({ ...a, tags: a.skills }))).map((g) => ({
    kind: 'topic',
    title: g.tag,
    url: tagPath(g.tag),
    subtitle: `${g.items.length} ${g.items.length === 1 ? 'piece' : 'pieces'} of work`,
  }));

  return { entries: [...pageEntries, ...articleEntries, ...(topics ? topicEntries : [])] };
}
