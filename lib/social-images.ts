/**
 * Social images: one Contentful asset, cropped to each platform's size by the Contentful Images
 * API (`w`, `h`, `fit=fill`, `f=<focus area>`, `fm=jpg`).
 *
 * Platforms are the ones used for work promotion: LinkedIn, Bluesky, YouTube and Instagram.
 * The Images API only crops around a named area (`f=center`, `top`, `faces`, ...); it has no crop
 * rectangle or x/y focal point. It also upscales small sources, so `socialImage` falls back to a
 * text card (/api/og) when the source is smaller than the format.
 *
 * Sizes as published by each platform (check them again when a platform changes its specs).
 */
import type { Media } from './blocks/types';
import { ogImageUrl } from './site';

export type SocialFormatId = 'linkCard' | 'youtubeThumbnail' | 'instagramPortrait' | 'instagramSquare' | 'vertical';

export interface SocialFormat {
  id: SocialFormatId;
  label: string;
  width: number;
  height: number;
  /** Where the format is used. */
  usedFor: string[];
}

export const SOCIAL_FORMATS: Record<SocialFormatId, SocialFormat> = {
  linkCard: {
    id: 'linkCard',
    label: 'Link card',
    width: 1200,
    height: 630,
    usedFor: ['LinkedIn post and link preview', 'Bluesky link card', 'Open Graph / Twitter card'],
  },
  youtubeThumbnail: { id: 'youtubeThumbnail', label: 'YouTube thumbnail', width: 1280, height: 720, usedFor: ['YouTube video thumbnail'] },
  instagramPortrait: { id: 'instagramPortrait', label: 'Instagram portrait (4:5)', width: 1080, height: 1350, usedFor: ['Instagram feed post and carousel'] },
  instagramSquare: { id: 'instagramSquare', label: 'Instagram square', width: 1080, height: 1080, usedFor: ['Instagram feed post', 'LinkedIn image post'] },
  vertical: {
    id: 'vertical',
    label: 'Vertical (9:16)',
    width: 1080,
    height: 1920,
    usedFor: ['YouTube Shorts cover', 'Instagram Reels cover and Stories'],
  },
};

export const SOCIAL_FORMAT_IDS = Object.keys(SOCIAL_FORMATS) as SocialFormatId[];

/** The areas the Images API can crop around (`f=`). */
export const FOCUS_AREAS = [
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top_left',
  'top_right',
  'bottom_left',
  'bottom_right',
  'face',
  'faces',
] as const;
export type FocusArea = (typeof FOCUS_AREAS)[number];

export const isFocusArea = (v: unknown): v is FocusArea => typeof v === 'string' && (FOCUS_AREAS as readonly string[]).includes(v);

const CONTENTFUL_IMAGE = /^(https?:)?\/\/images(\.eu)?\.ctfassets\.net\//;

/** Raster images the Images API can crop (not video, SVG or GIF animations). */
export function isCroppable(asset: Pick<Media, 'url' | 'contentType'> | null | undefined): boolean {
  if (!asset?.url || !CONTENTFUL_IMAGE.test(asset.url)) return false;
  const type = asset.contentType ?? '';
  return !type || (type.startsWith('image/') && type !== 'image/svg+xml' && type !== 'image/gif');
}

/** True when the source is known to be smaller than the format, so the crop would be upscaled. */
export function isTooSmall(asset: Pick<Media, 'width' | 'height'>, format: SocialFormat): boolean {
  if (!asset.width || !asset.height) return false;
  // `fit=fill` scales the source to cover the box, then crops: what matters is the scale factor.
  const scale = Math.max(format.width / asset.width, format.height / asset.height);
  return scale > 1;
}

/** The asset cropped to a format by the Images API, or `undefined` when it cannot be cropped. */
export function croppedImageUrl(asset: Media | null | undefined, formatId: SocialFormatId, focus: FocusArea = 'center'): string | undefined {
  if (!asset || !isCroppable(asset)) return undefined;
  const format = SOCIAL_FORMATS[formatId];
  const base = (asset.url.startsWith('//') ? `https:${asset.url}` : asset.url).split('?')[0];
  const params = new URLSearchParams({ w: String(format.width), h: String(format.height), fit: 'fill', f: focus, fm: 'jpg', q: '85' });
  return `${base}?${params}`;
}

export interface SocialImage {
  url: string;
  width: number;
  height: number;
  /** "crop": the asset cropped by Contentful. "card": a generated text card. */
  source: 'crop' | 'card';
}

export interface SocialImageOptions {
  asset?: Media | null;
  focus?: FocusArea;
  /** Text card fallback content. */
  title?: string;
  name?: string;
  subtitle?: string;
}

/**
 * The image for a format: the asset cropped by Contentful when it is a raster image large enough
 * for the format, otherwise a text card at the same size.
 */
export function socialImage(formatId: SocialFormatId, { asset, focus, title, name, subtitle }: SocialImageOptions): SocialImage {
  const format = SOCIAL_FORMATS[formatId];
  const crop = asset && !isTooSmall(asset, format) ? croppedImageUrl(asset, formatId, focus) : undefined;
  if (crop) return { url: crop, width: format.width, height: format.height, source: 'crop' };
  return { url: ogImageUrl(title, name, subtitle, formatId), width: format.width, height: format.height, source: 'card' };
}
