import type { NextApiRequest, NextApiResponse } from 'next';
import { getAllHomePageSlugs } from '../../lib/contentful/api';
import { secretMatches } from '../../lib/secret';

interface WebhookBody {
  sys?: { contentType?: { sys?: { id?: string } } };
  fields?: { slug?: Record<string, string> };
}

/**
 * Contentful webhook: refresh the pages an entry change affects.
 * Send the secret in the `x-vercel-reval-key` header. A case study refreshes its own page
 * (when the payload has a slug; unpublish payloads don't), and every change refreshes the home
 * and landing pages, which list case studies and share the footer and settings.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  if (!secretMatches(req.headers['x-vercel-reval-key'], process.env.CONTENTFUL_REVALIDATE_SECRET)) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  const body = (req.body ?? {}) as WebhookBody;
  const slug = body.fields?.slug?.['en-US'];
  const landing = ((await getAllHomePageSlugs()) ?? []) as { slug?: string }[];

  const paths = new Set<string>(['/']);
  for (const page of landing) if (page.slug) paths.add(`/${page.slug}`);
  if (body.sys?.contentType?.sys?.id === 'caseStudy' && slug) paths.add(`/articles/${slug}`);

  const results = await Promise.allSettled([...paths].map((path) => res.revalidate(path)));
  const failed = [...paths].filter((_, i) => results[i].status === 'rejected');
  if (failed.length) {
    console.error('Revalidation failed for', failed);
  }

  return res.status(failed.length === paths.size ? 500 : 200).json({
    revalidated: [...paths].filter((p) => !failed.includes(p)),
    failed,
  });
}
