/**
 * Placing a floating panel (a popover, a tooltip) beside its trigger, for browsers without CSS
 * anchor positioning. Lit-free.
 * @module elements/components/place
 */

export type Side = 'top' | 'right' | 'bottom' | 'left';
export type Align = 'start' | 'center' | 'end';

/** Whether the browser places popovers with CSS anchor positioning. */
export const hasAnchorPositioning = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('anchor-name: --pf');

/** `matches()` throws for selectors the browser doesn't know (`:popover-open` in older ones). */
export function safeMatches(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}

interface Box { left: number; top: number; right: number; bottom: number; width: number; height: number }

/**
 * Where a panel of `panel`'s size goes on `side` of `trigger`, aligned along that side, flipped to
 * the other side when it doesn't fit and kept `gap` inside the viewport. Pure, for tests.
 */
export function placeBeside(
  trigger: Box,
  panel: { width: number; height: number },
  side: Side,
  align: Align,
  gap: number,
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const along = (start: number, size: number, own: number) =>
    align === 'start' ? start : align === 'end' ? start + size - own : start + size / 2 - own / 2;
  const x0 = along(trigger.left, trigger.width, panel.width);
  const y0 = along(trigger.top, trigger.height, panel.height);
  const spots: Record<Side, [number, number]> = {
    top: [x0, trigger.top - panel.height - gap],
    right: [trigger.right + gap, y0],
    bottom: [x0, trigger.bottom + gap],
    left: [trigger.left - panel.width - gap, y0],
  };
  let [x, y] = spots[side] ?? spots.right;
  if (side === 'right' && x + panel.width > viewport.width) x = spots.left[0];
  if (side === 'left' && x < 0) x = spots.right[0];
  if (side === 'bottom' && y + panel.height > viewport.height) y = spots.top[1];
  if (side === 'top' && y < 0) y = spots.bottom[1];
  const clamp = (v: number, max: number) => Math.min(Math.max(gap, v), Math.max(gap, max - gap));
  return { x: clamp(x, viewport.width - panel.width), y: clamp(y, viewport.height - panel.height) };
}

/** Moves `panel` (fixed) beside `trigger`. */
export function placePanel(trigger: Element, panel: HTMLElement, side: Side, align: Align, gap: number): void {
  const { x, y } = placeBeside(trigger.getBoundingClientRect(), panel.getBoundingClientRect(), side, align, gap, {
    width: innerWidth,
    height: innerHeight,
  });
  panel.style.position = 'fixed';
  panel.style.margin = '0';
  panel.style.inset = 'auto';
  panel.style.left = `${x}px`;
  panel.style.top = `${y}px`;
}
