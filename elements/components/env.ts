/**
 * Small browser helpers with no dependencies (not even lit), so a host can import them, or
 * `sound.ts`, without loading Lit.
 * @module elements/components/env
 */

/** True when the reader asks for less motion. */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Reads a theme CSS variable from an element ("" when unset). */
export const cssVar = (el: Element, name: string): string =>
  typeof getComputedStyle === 'function' ? getComputedStyle(el).getPropertyValue(name).trim() : '';
