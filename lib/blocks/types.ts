/**
 * Block data, independent of where it comes from.
 *
 * Every block the site renders takes one of these plain shapes. Contentful entries are turned into
 * them by `from-contentful.ts`; a Markdown file, a test or an AI response can produce them the same
 * way, and the same components render the result. Each block has a `type`; everything else is
 * optional because drafts can be partial.
 *
 * Rich text uses the Contentful rich-text JSON format (`@contentful/rich-text-types`): an open,
 * documented document tree, so other sources can produce it too.
 */
import type { Document } from '@contentful/rich-text-types';

/** An image or video file. */
export interface Media {
  url: string;
  /** Short name; some galleries show it as a caption. */
  title?: string;
  /** Alt text: what the image shows. */
  description?: string;
  /** MIME type; `video/*` renders as a looping video. */
  contentType?: string;
  width?: number;
  height?: number;
}

export type RichDocument = Document;

/** A case study as shown in article grids and lists. */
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
  img?: Media;
  sys?: { id?: string };
  [key: string]: unknown;
}

export interface InfoMessage {
  title?: string;
  content: string;
  dismiss?: boolean;
}

export interface ListItem {
  title?: string;
  content?: string;
  /** Step number or date (timeline lists). */
  number?: string;
}

export interface Hotspot {
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HeroBlock {
  type: 'hero';
  /** Eyebrow above the headline. */
  tag?: string;
  /** The headline. `__word__` highlights a word. */
  title?: string;
  content?: string;
  image?: Media;
  infoMessage?: InfoMessage;
}

export interface IntroBlock {
  type: 'intro';
  client?: string;
  role?: string;
  duration?: string;
  overview?: string;
  primaryPageHeader?: boolean;
}

export interface HeaderBlock {
  type: 'header';
  /** Small eyebrow. */
  title?: string;
  /** The section's statement. */
  content?: string;
  primaryPageHeader?: boolean;
}

export interface ArticleBlock {
  type: 'article';
  title?: string;
  body?: RichDocument;
  /** Plain-text body (older entries). */
  text?: string;
  media?: Media[];
}

export interface ArticlesBlock {
  type: 'articles';
  /** Grid of tiles or a text list. */
  display: 'grid' | 'list';
  /** Layout variant, e.g. "gridBento" or "textImageList"; the theme decides when empty. */
  layout?: string;
  /** Show the tag filter. */
  filter?: boolean;
  articles: ArticleSummary[];
}

export interface ImageBlock {
  type: 'image';
  /** Caption. */
  title?: string;
  image?: Media;
  /** YouTube, Vimeo or .mp4 URL; replaces the image. */
  video?: string;
  /** "full" breaks out to the page width. */
  size?: 'full' | 'column';
}

export interface ImagesBlock {
  type: 'images';
  media: Media[];
  maxCols?: number;
}

export interface HotspotImageBlock {
  type: 'hotspotImage';
  title?: string;
  imageUrl?: string;
  hotspots: Hotspot[];
}

export interface QuoteBlock {
  type: 'quote';
  content?: string;
  /** Speaker's role. */
  title?: string;
  author?: string;
  authorImage?: Media;
  callToAction?: { title?: string; slug?: string };
}

export interface EmbedBlock {
  type: 'embed';
  title?: string;
  url?: string;
  caption?: string;
  displayFullWidth?: boolean;
}

export interface CodeBlock {
  type: 'code';
  title?: string;
  /** Prism language, e.g. "javascript" or "css". */
  language?: string;
  code?: string;
  /** Live demo URL (CodePen embed and the like). */
  embedurl?: string;
}

export interface ListBlock {
  type: 'list';
  title?: string;
  content?: string;
  /** "results", "timeline", "feature" or "content". */
  listType?: string;
  items: ListItem[];
}

/** The generated component previews (no data). */
export interface PreviewBlock {
  type: 'preview';
}

export type BlockData =
  | HeroBlock
  | IntroBlock
  | HeaderBlock
  | ArticleBlock
  | ArticlesBlock
  | ImageBlock
  | ImagesBlock
  | HotspotImageBlock
  | QuoteBlock
  | EmbedBlock
  | CodeBlock
  | ListBlock
  | PreviewBlock;

export type BlockType = BlockData['type'];

/** A block's fields without its `type`: what a block component takes as `data`. */
export type BlockFields<T extends BlockData> = Omit<T, 'type'>;
