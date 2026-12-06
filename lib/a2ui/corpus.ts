/**
 * The published work as one Markdown text (the /llms-full.txt content), for the A2UI agents.
 * Protected and unlisted case studies are never in it. Cached in memory for an hour.
 * @module lib/a2ui/corpus
 */
import { getArticleDocs, getFooter, getLoading, getSitemapEntries } from '../contentful/api';
import { buildLlmsFullTxt, listedArticles } from '../seo-feeds';
import { buildProfile } from '../profile';

const TTL_MS = 60 * 60_000;
let cached: { text: string; at: number } | null = null;

export async function getCorpus(): Promise<string> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.text;
  const [{ pages, articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  cached = { text: buildLlmsFullTxt(buildProfile(settings, footer), pages, articles, docs, process.env.SPACE), at: Date.now() };
  return cached.text;
}
