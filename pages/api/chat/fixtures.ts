import type { NextApiRequest, NextApiResponse } from 'next';
import { catalogId } from '../../../lib/a2ui/catalog';
import { chatFixtures, type ChatFixture } from '../../../lib/a2ui/fixtures';
import { getTaggedArticles } from '../../../lib/contentful/api';
import { devOnly } from '../../../lib/dev-only';
import type { ArticleSummary } from '../../../lib/blocks/types';

export interface ChatFixturesResponse {
  catalogId: string;
  /** Listed, unprotected case studies by slug: the only ones an answer's cards may link to. */
  articles: Record<string, ArticleSummary>;
  fixtures: ChatFixture[];
}

/**
 * GET → the chat mock-up's saved answers and the case studies they're grounded against (the live
 * chat's step 1b, #172). Development only: 404 when deployed.
 */
export default devOnly(async function handler(req: NextApiRequest, res: NextApiResponse<ChatFixturesResponse | { error: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
  const list = await getTaggedArticles();
  const id = catalogId();
  const articles = Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a]));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ catalogId: id, articles, fixtures: chatFixtures(list, id) });
});
