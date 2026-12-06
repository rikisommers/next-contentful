import type { GetServerSideProps } from "next";
import { getLoading } from "../lib/contentful/api";
import { tokensJson } from "../lib/tokens";
import { notFoundUnless } from '../lib/flags';

export default function TokensJson() {
  return null;
}

/** The site's design tokens as W3C Design Tokens JSON (lib/tokens), from the theme set in Contentful. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const off = notFoundUnless('tokens');
  if (off) return off;
  const settings = await getLoading();
  res.setHeader("Content-Type", "application/design-tokens+json; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.write(JSON.stringify(tokensJson(settings?.currentTheme), null, 2));
  res.end();
  return { props: {} };
};
