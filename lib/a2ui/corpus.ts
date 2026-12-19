/**
 * The published work for the A2UI agents: the whole of it as one Markdown text (the
 * /llms-full.txt content, for the pitch generator), or as an index and case studies to retrieve
 * from (the chat agent).
 * Protected and unlisted case studies are never in it. Cached in memory for an hour.
 * @module lib/a2ui/corpus
 */
import { getArticleDocs, getFooter, getLoading, getSitemapEntries, getTaggedArticles } from '../contentful/api';
import type { ArticleSummary } from '../blocks/types';
import { buildKnowledge, type Knowledge } from './knowledge';
import { buildLlmsFullTxt, listedArticles } from '../seo-feeds';
import { buildProfile } from '../profile';

const TTL_MS = 60 * 60_000;
let cached: { text: string; at: number } | null = null;
let knowledge: { value: Knowledge; at: number } | null = null;

/** The chat agent's index and case studies (lib/a2ui/knowledge.ts). Cached like the corpus. */
export async function getKnowledge(): Promise<Knowledge> {
  if (knowledge && Date.now() - knowledge.at < TTL_MS) return knowledge.value;
  const [{ articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  knowledge = { value: buildKnowledge(buildProfile(settings, footer), articles, docs, process.env.SPACE), at: Date.now() };
  return knowledge.value;
}

export async function getCorpus(): Promise<string> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.text;
  const [{ pages, articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  cached = { text: buildLlmsFullTxt(buildProfile(settings, footer), pages, articles, docs, process.env.SPACE), at: Date.now() };
  return cached.text;
}

let known: { articles: Record<string, ArticleSummary>; at: number } | null = null;

/** Listed, unprotected case studies by slug: the only ones an answer's cards may link to. Cached like the corpus. */
export async function getKnownArticles(): Promise<Record<string, ArticleSummary>> {
  if (known && Date.now() - known.at < TTL_MS) return known.articles;
  const list = await getTaggedArticles();
  known = { articles: Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a])), at: Date.now() };
  return known.articles;
}

/** The known case studies an answer names (its cards and links), for the client to ground it. */
export function articlesIn(messages: unknown, articles: Record<string, ArticleSummary>): Record<string, ArticleSummary> {
  const text = JSON.stringify(messages);
  return Object.fromEntries(Object.entries(articles).filter(([slug]) => text.includes(`"${slug}"`) || text.includes(`/articles/${slug}`)));
}
