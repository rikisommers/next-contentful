/**
 * Shapes of Contentful data that components render directly (outside the block system).
 * Blocks use the source-independent types in `lib/blocks/types.ts`, filled by
 * `lib/blocks/from-contentful.ts`. Everything is optional because drafts can be partial.
 */
import type { ArticleSummary, Media } from '../blocks/types';

/** A Contentful asset: the same shape as a block's `Media`. */
export type ContentfulAsset = Media;

/** Case studies in article grids and lists. */
export type { ArticleSummary };

export interface Collection<T> {
  items: T[];
}

export interface SocialLink {
  title?: string;
  url?: string;
  icon?: ContentfulAsset;
}

/** The footer entry (not a case-study block: rendered by BlockFooter on every page). */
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
