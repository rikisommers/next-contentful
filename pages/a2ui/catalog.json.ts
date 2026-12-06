import type { GetServerSideProps } from 'next';
import { buildCatalog } from '../../lib/a2ui/catalog';
import { notFoundUnless } from '../../lib/flags';

export default function A2uiCatalog() {
  return null;
}

/** The site's A2UI catalog (lib/a2ui/catalog.ts): the blocks an agent may answer with. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const off = notFoundUnless('a2uiCatalog');
  if (off) return off;
  res.setHeader('Content-Type', 'application/schema+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.write(JSON.stringify(buildCatalog(), null, 2));
  res.end();
  return { props: {} };
};
