/**
 * Corners a control squares off when `pf-control-group` joins it to its neighbours. The group sets
 * `--pf-group-ss`, `--pf-group-se`, `--pf-group-es` and `--pf-group-ee` (start-start, start-end,
 * end-start, end-end) to `0` on each child; a control reads them on the surface that draws its
 * border, falling back to its own radius. Custom properties inherit, so each control also clears
 * them for what it slots in (a button in an input's actions keeps its own corners). Borderless
 * controls (buttons) draw `--pf-group-outline`, an inset ring in the inputs' border colour, so the
 * bar reads as one; it adds no size.
 * @module elements/components/group-corners
 */
import { css, unsafeCSS, type CSSResult } from 'lit';

/** The four corner declarations, each the group's value or `radius`. */
export const groupCorners = (radius: string): CSSResult =>
  unsafeCSS(`border-start-start-radius: var(--pf-group-ss, ${radius});
      border-start-end-radius: var(--pf-group-se, ${radius});
      border-end-start-radius: var(--pf-group-es, ${radius});
      border-end-end-radius: var(--pf-group-ee, ${radius});`);

/** Clears the group's corners for slotted content. */
export const groupCornersReset = css`
  slot { --pf-group-ss: initial; --pf-group-se: initial; --pf-group-es: initial; --pf-group-ee: initial; --pf-group-outline: initial; }
`;
