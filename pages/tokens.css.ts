import type { GetServerSideProps } from "next";
import { getLoading } from "../lib/contentful/api";
import { tokensCss } from "../lib/tokens";
import { notFoundUnless } from '../lib/flags';

export default function TokensCss() {
  return null;
}

/** The site's design tokens as CSS custom properties (lib/tokens), from the theme set in Contentful. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const off = notFoundUnless('tokens');
  if (off) return off;
  const settings = await getLoading();
  res.setHeader("Content-Type", "text/css; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.write(tokensCss(settings?.currentTheme));
  res.end();
  return { props: {} };
};
