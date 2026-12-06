import type { GetServerSideProps } from 'next';
import { getArticleDocs, getFooter, getLoading, getSitemapEntries } from '../lib/contentful/api';
import { buildRssFeed, listedArticles } from '../lib/seo-feeds';
import { buildProfile } from '../lib/profile';
import { notFoundUnless } from '../lib/flags';

export default function FeedXml() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const off = notFoundUnless('rss');
  if (off) return off;
  const [{ articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(buildRssFeed(articles, buildProfile(settings, footer), process.env.SPACE, docs));
  res.end();
  return { props: {} };
};
