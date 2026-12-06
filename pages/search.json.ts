import type { GetServerSideProps } from 'next';
import { getArticleDocs, getSitemapEntries } from '../lib/contentful/api';
import { listedArticles } from '../lib/seo-feeds';
import { buildSearchIndex } from '../lib/search-index';

export default function SearchJson() {
  return null;
}

/** The site search index (lib/search-index.ts), loaded by the ⌘K palette when it opens. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const { pages, articles } = await getSitemapEntries();
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(JSON.stringify(buildSearchIndex(pages, articles, docs, process.env.SPACE)));
  res.end();
  return { props: {} };
};
