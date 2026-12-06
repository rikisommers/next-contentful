/**
 * Normalise a CMS-entered link.
 * - Absolute URLs, mailto:, tel:, #anchors and /paths are returned unchanged.
 * - Bare domains ("github.com/me", "www.site.com") become https:// URLs, so they are not
 *   treated as relative routes (which 404 and get prefetched by next/link).
 * - Anything else is treated as a site path ("work" -> "/work").
 * @param {string|null|undefined} url
 * @returns {string|null}
 */
export function toHref(url: unknown): string | null {
  if (!url || typeof url !== "string") return null;
  const value = url.trim();
  if (!value) return null;
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(value)) return value;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$|\?)/i.test(value)) return `https://${value}`;
  return `/${value}`;
}

/** True for links that leave the site. */
export function isExternalHref(href: unknown): href is string {
  return typeof href === "string" && /^https?:\/\//i.test(href);
}

/** Props for an anchor/Link: external links open in a new tab safely. */
export interface LinkProps {
  href: string;
  target?: "_blank";
  rel?: string;
}

export function linkProps(url: unknown): LinkProps {
  const href = toHref(url);
  return isExternalHref(href)
    ? { href, target: "_blank" as const, rel: "noopener noreferrer" }
    : { href: href ?? "#" };
}

/** CMS page slug -> route ("home" is served at "/"). */
export function pagePathFromSlug(slug?: string | null): string {
  if (!slug) return "/";
  return slug === "home" ? "/" : `/${slug}`;
}

/** Same-site path or "/", so `?redirect=` values can't send visitors to another site. */
export function safeRedirectPath(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/";
}
