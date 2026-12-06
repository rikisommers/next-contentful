import type { NextApiRequest, NextApiResponse } from 'next';
import { getArticleDocs, getSitemapEntries } from '../../lib/contentful/api';
import { buildArticleMarkdown, listedArticles } from '../../lib/seo-feeds';
import { isEnabled } from '../../lib/flags';

/**
 * Serves /articles/<slug>.md (rewritten here in next.config.ts): one listed case study or post
 * as Markdown, for AI assistants and readers. Unlisted and protected articles are 404.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isEnabled('llmsFiles')) {
    res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Not found');
    return;
  }
  const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
  const { articles } = await getSitemapEntries();
  const article = listedArticles(articles, process.env.SPACE).find((a) => a.slug === slug);
  const doc = article && (await getArticleDocs([article]))[slug];
  if (!article || !doc?.length) {
    res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Not found');
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.send(buildArticleMarkdown(article, doc));
}
