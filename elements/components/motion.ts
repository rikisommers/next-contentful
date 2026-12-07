/**
 * Motion tokens: the easings and durations the site animates with.
 * Framework-free, so React (Motion), Lit or plain CSS can share the same timing.
 * Durations are in seconds (Motion's unit); CSS output converts them to ms.
 * @module elements/components/motion
 */

export type CubicBezier = readonly [number, number, number, number];

/** Named cubic-bezier easings. Pass one to Motion as `ease`, or use `cssEasing()`. */
export const easing = {
  /** Fast start, long settle: reveals, tiles, page wipes. */
  outExpo: [0.16, 1, 0.3, 1],
  /** Gentler settle: text lines and words, modals. */
  outCubic: [0.33, 1, 0.68, 1],
  /** Symmetric: elements that move across the screen. */
  inOutCubic: [0.65, 0, 0.35, 1],
  /** Pulls back before leaving: exits. */
  inBack: [0.36, 0, 0.66, -0.56],
} as const satisfies Record<string, CubicBezier>;

/** Durations in seconds. */
export const duration = {
  fast: 0.2,
  base: 0.3,
  slow: 0.6,
  slower: 1,
} as const satisfies Record<string, number>;

export type EasingName = keyof typeof easing;
export type DurationName = keyof typeof duration;

/** `cubic-bezier(...)` for CSS. */
export const cssEasing = (curve: CubicBezier): string => `cubic-bezier(${curve.join(", ")})`;

/** Seconds to a CSS time, in ms. */
export const cssDuration = (seconds: number): string => `${Math.round(seconds * 1000)}ms`;

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Motion tokens as CSS custom properties: `--ease-out-expo`, `--duration-base`... */
export function motionCssVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [name, curve] of Object.entries(easing)) vars[`--ease-${kebab(name)}`] = cssEasing(curve);
  for (const [name, seconds] of Object.entries(duration)) vars[`--duration-${kebab(name)}`] = cssDuration(seconds);
  return vars;
}
