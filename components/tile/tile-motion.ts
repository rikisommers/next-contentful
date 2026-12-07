/**
 * Tailwind classes for the tiles' hover effects. The tile link has `group`; each effect plays on
 * hover and on keyboard focus. Transitions use the named motion tokens (`--ease-out-expo`), and
 * the site's reduced-motion rule shortens them to nothing. Kept as whole class strings so
 * Tailwind finds them.
 */

/** The timing every tile hover effect shares (0.55s, ease-out-expo). */
export const hoverTransition =
  "transition-[translate,scale,opacity,clip-path] duration-[550ms] ease-[var(--ease-out-expo)]";

/** Hidden a little to the left; slides in and fades up. */
export const slideInOnHover =
  "-translate-x-5 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100";

/** Slightly enlarged; settles to its size. */
export const settleOnHover = "scale-120 group-hover:scale-100 group-focus-visible:scale-100";

/** Grows a little. */
export const growOnHover = "group-hover:scale-110 group-focus-visible:scale-110";

/** Below the tile; rises into it. */
export const riseOnHover = "translate-y-full group-hover:translate-y-0 group-focus-visible:translate-y-0";
