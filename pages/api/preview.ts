import type { NextApiRequest, NextApiResponse } from 'next';
import { getPreviewPostBySlug } from '../../lib/contentful/api';
import { secretMatches } from '../../lib/secret';

/**
 * Enter preview mode for a case study: `/api/preview?secret=…&slug=…`.
 * Redirects to the slug Contentful returns, never to the query value, so it can't be an open redirect.
 */
export default async function preview(req: NextApiRequest, res: NextApiResponse) {
  const { secret, slug } = req.query;

  if (!secretMatches(secret, process.env.CONTENTFUL_PREVIEW_SECRET) || typeof slug !== 'string' || !slug) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  const post = (await getPreviewPostBySlug(slug)) as { slug?: string } | null;
  if (!post?.slug) {
    return res.status(401).json({ message: 'Invalid slug' });
  }

  res.setPreviewData({});
  res.redirect(307, `/articles/${encodeURIComponent(post.slug)}`);
}
