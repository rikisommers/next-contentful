import type { NextApiRequest, NextApiResponse } from 'next';
import { getPost } from '../../../lib/contentful/api';
import { blocksFromContentful } from '../../../lib/blocks/from-contentful';
import { isEnabled } from '../../../lib/flags';
import { REVALIDATE_SECONDS } from '../../../lib/contentful/global';
import type { SplitCaseStudy } from '../../../lib/split-view';

/**
 * A case study's title and plain blocks, for the split view's pane (`components/split-view`).
 * Protected case studies answer 403 with no content: the pane sends the visitor to the full page,
 * which has the password gate. Only with the `splitView` flag on.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isEnabled('splitView')) return res.status(404).json({ message: 'Not found' });
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
  const post = slug ? await getPost(slug) : null;
  if (!post) return res.status(404).json({ message: 'Not found' });
  if (post.protected) {
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(403).json({ message: 'Protected', protected: true });
  }

  // Same freshness as the article page (ISR); the CDN serves it meanwhile.
  res.setHeader('Cache-Control', `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=86400`);
  const body: SplitCaseStudy = {
    slug,
    title: post.title ?? '',
    subtitle: post.subtitle ?? '',
    blocks: blocksFromContentful(post.csblocksCollection),
  };
  return res.status(200).json(body);
}
