import type { ComponentPropsWithoutRef, CSSProperties } from "react";
import type Link from "next/link";
import type { ArticleSummary } from "../../lib/contentful/types";

/** Props every post tile accepts. Extra props are passed on to the tile's link. */
export interface PostTileProps
  extends Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "children"> {
  post?: ArticleSummary | null;
  /** Aspect-ratio suffix for the `aspect-*` class, e.g. "square" or "video". */
  aspect?: string;
  /** Layout hint, e.g. "col" (only some tiles use it). */
  layout?: string;
  /** Sound played on click (see `useRouteAudio`). */
  "data-audio-click"?: string;
  /** Sound played on hover (see `useRouteAudio`). */
  "data-audio-hover"?: string;
}

/** Inline style that may set CSS custom properties such as `--hover-text`. */
export type StyleWithVars = CSSProperties & Record<`--${string}`, string>;
