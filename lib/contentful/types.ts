/**
 * Shapes of the Contentful GraphQL data the block components render.
 * Fields mirror the fragments in `queries/fragments.ts`; everything is optional
 * because drafts can be partial. Contentful returns null for empty fields; the
 * components treat null and undefined alike, so the types only say "optional".
 */
import type { Document } from '@contentful/rich-text-types';

export interface ContentfulAsset {
  url: string;
  title?: string;
  description?: string;
  contentType?: string;
  width?: number;
  height?: number;
}

export interface Collection<T> {
  items: T[];
}

export interface RichText {
  json: Document;
  links?: unknown;
}

/**
 * A case study as listed in article grids and lists (the `articlesCollection`
 * items in `BLOCK_FRAGMENTS`). The post-tile components all render this shape.
 */
export interface ArticleSummary {
  title?: string;
  subtitle?: string;
  slug?: string;
  client?: string;
  /** Not queried yet; some tiles show it when present. */
  date?: string;
  /** Accent colour for the tile. */
  color?: string;
  tags?: string[];
  img?: ContentfulAsset;
  sys?: { id?: string };
  [key: string]: unknown;
}

export interface BlockArticleData {
  title?: string;
  content?: { content?: string };
  contentRich?: RichText;
  img?: ContentfulAsset[];
  imgCollection?: Collection<ContentfulAsset>;
}

export interface BlockArticlesData {
  type?: string;
  filter?: boolean;
  articlesCollection?: Collection<ArticleSummary>;
}

export interface BlockCodeData {
  title?: string;
  /** Prism language, e.g. "javascript" or "tsx". */
  type?: string;
  code?: string;
  embedurl?: string;
}

export interface BlockEmbedData {
  title?: string;
  url?: string;
  caption?: string;
  displayFullWidth?: boolean;
}

export interface SocialLink {
  title?: string;
  url?: string;
  icon?: ContentfulAsset;
}

export interface BlockFooterData {
  type?: string;
  title?: string;
  content?: string;
  cta?: string;
  ctalink?: string;
  email?: string;
  phone?: string;
  address?: string;
  privacypolicy?: string;
  cookiespolicy?: string;
  socialCollection?: Collection<SocialLink>;
}

export interface BlockHeaderData {
  title?: string;
  content?: string;
  primaryPageHeader?: boolean;
}

export interface InfoMessage {
  title?: string;
  content: string;
  dismiss?: boolean;
}

export interface Hotspot {
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BlockHotspotImageData {
  title?: string;
  imageUrl?: string;
  hotspots?: { hotspots?: Hotspot[] };
}

export interface BlockImagesData {
  maxCols?: number;
  imagesCollection?: Collection<ContentfulAsset>;
}

export interface BlockImageData {
  title?: string;
  image?: ContentfulAsset;
  video?: string;
  size?: string | string[];
}

export interface BlockIntroData {
  overview?: string;
  duration?: string;
  client?: string;
  role?: string;
  primaryPageHeader?: boolean;
}

export interface ListItem {
  title?: string;
  content?: string;
  number?: string;
}

export interface BlockListData {
  title?: string;
  /** Contentful stores the list type as a one-item array, e.g. ["results"]. */
  type?: string[];
  itemsCollection?: Collection<ListItem>;
}

export interface BlockQuoteData {
  title?: string;
  content?: string;
  callToAction?: { title?: string; slug?: string };
}
