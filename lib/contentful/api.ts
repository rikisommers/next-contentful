/**
 * Contentful data-fetching functions. Each one composes the GraphQL client with query fragments.
 * Entries are returned as plain objects shaped by the query; components read the fields they need.
 * @module lib/contentful/api
 */

import { fetchGraphQL, buildSpaceFilter, gqlString, type GraphQLResponse } from './client';
import { FOOTER_GRAPHQL_FIELDS, GLOBAL_GRAPHQL_FIELDS, THEME_GRAPHQL_FIELDS } from './queries/page';
import { POST_GRAPHQL_FIELDS } from './queries/post';
import { LANDING_GRAPHQL_FIELDS } from './queries/landing';
import type { ArticleDocs, FeedArticle, SitemapPage } from '../seo-feeds';
import { articleDoc } from '../article-content';
import { isCaseStudyListed } from '../case-study-visibility';
import { mediaFromContentful } from '../blocks/from-contentful';
import type { ArticleSummary } from '../blocks/types';

/** A Contentful entry as returned by GraphQL: the queried fields, read field by field in components. */
export type ContentfulEntry = Record<string, any>;

// ---------------------------------------------------------------------------
// Extractors: safely pull items from GraphQL responses
// ---------------------------------------------------------------------------

function extractItems<T = ContentfulEntry>(response: GraphQLResponse, collectionKey: string): T[] {
  return response?.data?.[collectionKey]?.items ?? [];
}

function extractFirstItem<T = ContentfulEntry>(response: GraphQLResponse, collectionKey: string): T | null {
  return extractItems<T>(response, collectionKey)[0] ?? null;
}

/** `where` clause limiting a collection to entries tagged with this site's SPACE tag. */
function spaceWhere(): string {
  return process.env.SPACE
    ? `, where: { contentfulMetadata: { tags: { id_contains_some: [${gqlString(process.env.SPACE)}] } } }`
    : '';
}

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

/** Find a case study (including drafts) by slug, for preview mode. */
export async function getPreviewPostBySlug(slug: string): Promise<{ slug: string } | null> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(where: { slug: ${gqlString(slug)} }, preview: true, limit: 1) {
        items { slug }
      }
    }`,
    true
  );
  return extractFirstItem<{ slug: string }>(response, 'caseStudyCollection');
}

// ---------------------------------------------------------------------------
// Landing pages
// ---------------------------------------------------------------------------

/** A landing page (`home` content type) with its blocks, or `null` when the slug isn't found. */
export async function getLandingPage(slug: string): Promise<ContentfulEntry | null> {
  const spaceFilter = buildSpaceFilter(process.env.SPACE);
  try {
    const response = await fetchGraphQL(
      `query {
        homeCollection(where: { slug: ${gqlString(slug)}${spaceFilter} }, limit: 1) {
          items { ${LANDING_GRAPHQL_FIELDS} }
        }
      }`
    );
    const data = extractFirstItem(response, 'homeCollection');
    if (!data) {
      console.warn('No data found for slug:', slug);
    }
    return data;
  } catch (error) {
    console.error('Error fetching landing page:', error);
    return null;
  }
}

/** Slugs and titles of this site's landing pages. */
export async function getAllHomePageSlugs(): Promise<{ slug: string; title: string | null }[]> {
  const response = await fetchGraphQL(
    `query {
      homeCollection(where: { contentfulMetadata: { tags: { id_contains_some: [${gqlString(process.env.SPACE)}] } } }) {
        items { slug title }
      }
    }`
  );
  return extractItems(response, 'homeCollection');
}

// ---------------------------------------------------------------------------
// Case studies
// ---------------------------------------------------------------------------

/** Slugs of the newest case studies, for pre-rendering. Others render on first request. */
export async function getCaseStudySlugs(limit = 10): Promise<{ slug: string }[]> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(limit: ${Number(limit)}, order: sys_firstPublishedAt_DESC) {
        items { slug }
      }
    }`
  );
  return extractItems<{ slug: string }>(response, 'caseStudyCollection').filter((item) => item.slug);
}

/** A case study with all its blocks, or `null` when the slug isn't found. */
export async function getPost(slug: string, preview = false): Promise<ContentfulEntry | null> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(where: { slug: ${gqlString(slug)} }, limit: 1, preview: ${preview}) {
        items { ${POST_GRAPHQL_FIELDS} }
      }
    }`,
    preview
  );
  return extractFirstItem(response, 'caseStudyCollection');
}

/** A case study's main image and texts, for the social image preview (/social, development only). */
export interface SocialImageEntry {
  slug: string;
  title: string | null;
  subtitle: string | null;
  protected: boolean;
  /** Focus area for social crops (`socialFocus` field); `null` = center. */
  socialFocus: string | null;
  img: { url: string; title?: string; description?: string; contentType?: string; width?: number; height?: number } | null;
}

/** Every case study with its main image, newest first. */
export async function getSocialImageEntries(): Promise<SocialImageEntry[]> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(limit: 200, order: sys_firstPublishedAt_DESC) {
        items { slug title subtitle protected socialFocus img { url title description contentType width height } }
      }
    }`
  );
  return extractItems<ContentfulEntry>(response, 'caseStudyCollection')
    .filter((item) => item.slug)
    .map((item) => ({
      slug: item.slug,
      title: item.title ?? null,
      subtitle: item.subtitle ?? null,
      protected: item.protected === true,
      socialFocus: item.socialFocus ?? null,
      img: item.img?.url ? item.img : null,
    }));
}

/**
 * Case studies for the tag pages, newest first, as article tiles. Only listed ones (with blocks,
 * for this site) that are not password-protected: the same set the sitemap and feeds use.
 */
export async function getTaggedArticles(): Promise<ArticleSummary[]> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(limit: 200, order: sys_firstPublishedAt_DESC) {
        items {
          slug title subtitle client color tags protected
          img { url title description contentType width height }
          contentfulMetadata { tags { id } }
          csblocksCollection(limit: 1) { total }
        }
      }
    }`
  );
  return extractItems<ContentfulEntry>(response, 'caseStudyCollection')
    .filter(
      (item) =>
        item.slug &&
        !item.protected &&
        isCaseStudyListed({
          blockCount: item.csblocksCollection?.total ?? 0,
          tags: (item.contentfulMetadata?.tags ?? []).map((t: { id: string }) => t.id),
        })
    )
    .map((item) => {
      const summary: ArticleSummary = { slug: item.slug, title: item.title ?? undefined, tags: item.tags ?? [] };
      if (item.subtitle) summary.subtitle = item.subtitle;
      if (item.client) summary.client = item.client;
      if (item.color) summary.color = item.color;
      const img = mediaFromContentful(item.img);
      if (img) summary.img = img;
      return summary;
    });
}

/** Every distinct tag used on case studies, for the tag filter. */
export async function getAllBlogTags(preview = false): Promise<string[]> {
  const response = await fetchGraphQL(
    `query {
      caseStudyCollection(preview: ${preview}, order: title_ASC) {
        items { tags }
      }
    }`,
    preview
  );
  const items = extractItems<{ tags?: string[] | null }>(response, 'caseStudyCollection');
  return [...new Set(items.flatMap((item) => item.tags ?? []))];
}

// ---------------------------------------------------------------------------
// Footer, settings and themes
// ---------------------------------------------------------------------------

/**
 * The footer entry for this site. Filtered by the SPACE tag: the Contentful space holds
 * footers for several sites, and an unfiltered query returns an arbitrary one.
 */
export async function getFooter(preview = false): Promise<ContentfulEntry | null> {
  const response = await fetchGraphQL(
    `query {
      footerCollection(limit: 1${spaceWhere()}) {
        items { ${FOOTER_GRAPHQL_FIELDS} }
      }
    }`,
    preview
  );
  return extractFirstItem(response, 'footerCollection');
}

/** This site's settings entry (identity, profile, loading and 404 text, theme). */
export async function getLoading(preview = false): Promise<ContentfulEntry | null> {
  const response = await fetchGraphQL(
    `query {
      settingsCollection(
        where: { contentfulMetadata: { tags: { id_contains_some: [${gqlString(process.env.SPACE)}] } } },
        limit: 1
      ) {
        items { ${GLOBAL_GRAPHQL_FIELDS} }
      }
    }`,
    preview
  );
  return extractFirstItem(response, 'settingsCollection');
}

/** Saved theme entries, for the development theme editor. */
export async function getThemes(preview = false): Promise<ContentfulEntry[]> {
  const response = await fetchGraphQL(
    `query {
      themeCollection(limit: 10) {
        items {
          sys { id }
          ${THEME_GRAPHQL_FIELDS}
        }
      }
    }`,
    preview
  );
  return extractItems(response, 'themeCollection');
}

// ---------------------------------------------------------------------------
// SEO feeds
// ---------------------------------------------------------------------------

interface SitemapCaseStudy {
  slug: string;
  title?: string | null;
  subtitle?: string | null;
  client?: string | null;
  tags?: string[] | null;
  blog?: boolean | null;
  protected?: boolean | null;
  sys?: { publishedAt?: string | null; firstPublishedAt?: string | null };
  contentfulMetadata?: { tags?: { id: string }[] };
  csblocksCollection?: { total?: number };
}

/**
 * Every published page and case study with dates, tags, block counts and (for
 * case studies) the intro facts, for the sitemap, RSS, llms.txt and /resume.json.
 * Visibility filtering happens in lib/case-study-visibility.ts.
 */
export async function getSitemapEntries(): Promise<{ pages: SitemapPage[]; articles: FeedArticle[] }> {
  const response = await fetchGraphQL(
    `query {
      homeCollection(limit: 100${spaceWhere()}) {
        items { slug title sys { publishedAt } }
      }
      caseStudyCollection(limit: 200, order: sys_firstPublishedAt_DESC) {
        items {
          slug title subtitle client tags blog protected
          sys { publishedAt firstPublishedAt }
          contentfulMetadata { tags { id } }
          csblocksCollection(limit: 1) { total }
        }
      }
    }`
  );
  const pages = extractItems<{ slug: string; title?: string | null; sys?: { publishedAt?: string | null } }>(
    response,
    'homeCollection'
  );
  return {
    pages: pages.map((p) => ({
      slug: p.slug,
      title: p.title ?? null,
      updatedAt: p.sys?.publishedAt ?? null,
    })),
    articles: extractItems<SitemapCaseStudy>(response, 'caseStudyCollection').map((a) => ({
      slug: a.slug,
      title: a.title ?? null,
      subtitle: a.subtitle ?? null,
      client: a.client ?? null,
      skills: a.tags ?? [],
      blog: a.blog === true,
      publishedAt: a.sys?.publishedAt ?? null,
      firstPublishedAt: a.sys?.firstPublishedAt ?? null,
      siteTags: (a.contentfulMetadata?.tags ?? []).map((t) => t.id),
      blockCount: a.csblocksCollection?.total ?? 0,
      protected: a.protected === true,
    })),
  };
}

/**
 * The full body of each article, keyed by slug, for RSS `content:encoded`, Markdown and
 * /llms-full.txt. Pass only listed articles (`listedArticles`): protected ones are skipped anyway.
 */
export async function getArticleDocs(articles: FeedArticle[]): Promise<ArticleDocs> {
  const entries = await Promise.all(
    articles
      .filter((a) => !a.protected)
      .map(async (a) => [a.slug, articleDoc(await getPost(a.slug))] as const)
  );
  return Object.fromEntries(entries);
}
