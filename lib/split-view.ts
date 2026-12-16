/**
 * The split view: on extra-large screens a case study opened from a grid on a landing page shows
 * in a pane beside the grid instead of replacing it (`components/split-view.tsx`).
 *
 * The Pages Router's route masking does it without the App Router: the page is pushed as itself
 * with a `caseStudy` query (`/[slug]?caseStudy=x`), shown as `/articles/x`. The landing page stays
 * mounted, Back closes the pane, and a reload or a shared link renders the full article page.
 * @module lib/split-view
 */
import type { BlockData } from './blocks/types';

/** The query key that holds the open case study's slug. */
export const SPLIT_QUERY = 'caseStudy';

/** Screens this wide and wider get the split view (Tailwind's `xl`). */
export const SPLIT_MEDIA = '(min-width: 1280px)';

/** What `/api/case-study/<slug>` answers. */
export interface SplitCaseStudy {
  slug: string;
  title: string;
  subtitle: string;
  blocks: BlockData[];
}

type Query = Record<string, string | string[] | undefined>;

/**
 * The case study slug a link opens, or `null` when it goes elsewhere: same origin,
 * `/articles/<slug>` exactly (not the `.md` alternate), no hash.
 */
export function caseStudySlugOf(href: string, origin: string): string | null {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin || url.hash) return null;
  const match = /^\/articles\/([^/.]+)\/?$/.exec(url.pathname);
  return match ? decodeURIComponent(match[1]) : null;
}

/** The open case study's slug from the router's query. */
export function openSlug(query: Query): string | null {
  const value = query[SPLIT_QUERY];
  return typeof value === 'string' && value ? value : null;
}

/** `pathname` (`/[slug]`) filled in from `query`, with any other query values kept as a search string. */
export function resolvePath(pathname: string, query: Query): string {
  const rest = new URLSearchParams();
  const used = new Set<string>();
  const path = pathname.replace(/\[(\.\.\.)?([^\]]+)\]/g, (_, spread: string | undefined, name: string) => {
    used.add(name);
    const value = query[name];
    const parts = Array.isArray(value) ? value : value ? [value] : [];
    return (spread ? parts : parts.slice(0, 1)).map(encodeURIComponent).join('/');
  });
  for (const [key, value] of Object.entries(query)) {
    if (used.has(key) || key === SPLIT_QUERY || value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) rest.append(key, v);
  }
  const search = rest.toString();
  return search ? `${path}?${search}` : path;
}

/**
 * The key `_app` gives the page. Normally its URL; while a case study is open in the split view,
 * the URL of the page underneath, so the landing page isn't remounted (and doesn't play its
 * exit transition) when the pane opens, changes or closes.
 */
export function pageKey(pathname: string, query: Query, asPath: string): string {
  return openSlug(query) ? resolvePath(pathname, query) : asPath;
}
