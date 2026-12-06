import type { GetServerSideProps } from 'next';
import { getArticleDocs, getFooter, getLoading, getSitemapEntries } from '../lib/contentful/api';
import { buildLlmsFullTxt, listedArticles } from '../lib/seo-feeds';
import { buildProfile } from '../lib/profile';
import { notFoundUnless } from '../lib/flags';

/** /llms-full.txt: the /llms.txt summary plus the full Markdown of every listed case study and post. */
export default function LlmsFullTxt() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const off = notFoundUnless('llmsFiles');
  if (off) return off;
  const [{ pages, articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(buildLlmsFullTxt(buildProfile(settings, footer), pages, articles, docs, process.env.SPACE));
  res.end();
  return { props: {} };
};
