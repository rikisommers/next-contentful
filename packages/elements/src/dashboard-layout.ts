/**
 * Layout maths for `pf-dashboard`: widgets on a grid of columns and rows, placed, moved and resized
 * without overlapping. Pure functions on plain data.
 */

/** A widget's place on the full grid: column `x`, row `y`, `w` columns wide, `h` rows tall. */
export interface DashboardItem {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
}

export type Rect = Pick<DashboardItem, 'x' | 'y' | 'w' | 'h'>;

/** The smallest a widget may be, unless it sets its own larger minimum. */
export const MIN_SIZE = { w: 2, h: 2 };
export const MAX_ROWS = 100;

/** Whether two rectangles share a cell. */
export function collides(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const int = (value: unknown, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? n : fallback;
};

/** The widget's size limits on a grid of `columns`. */
export function limits(item: Partial<DashboardItem>, columns: number) {
  const minW = Math.min(columns, Math.max(MIN_SIZE.w, int(item.minW, MIN_SIZE.w)));
  const minH = Math.max(MIN_SIZE.h, int(item.minH, MIN_SIZE.h));
  const maxW = Math.min(columns, Math.max(minW, item.maxW && item.maxW > 0 ? int(item.maxW, columns) : columns));
  const maxH = Math.min(MAX_ROWS, Math.max(minH, item.maxH && item.maxH > 0 ? int(item.maxH, MAX_ROWS) : MAX_ROWS));
  return { minW, minH, maxW, maxH };
}

/** Keeps a widget inside the grid and within its size limits. */
export function clampItem<T extends DashboardItem>(item: T, columns: number): T {
  const { minW, minH, maxW, maxH } = limits(item, columns);
  const w = Math.min(maxW, Math.max(minW, int(item.w, minW)));
  const h = Math.min(maxH, Math.max(minH, int(item.h, minH)));
  const x = Math.min(columns - w, Math.max(0, int(item.x, 0)));
  const y = Math.min(MAX_ROWS - h, Math.max(0, int(item.y, 0)));
  return { ...item, x, y, w, h };
}

/**
 * Settles a layout so nothing overlaps. The widgets in `fixed` keep their places; every other widget
 * stays where it is unless it overlaps one already settled, in which case it moves down just below
 * it (and may push the ones under it in turn). Widgets aren't pulled up into gaps: a dashboard keeps
 * the space its owner left.
 */
export function settle<T extends DashboardItem>(items: T[], columns: number, fixed: string[] = []): T[] {
  const clamped = items.map((item) => clampItem(item, columns));
  const placed: T[] = clamped.filter((item) => fixed.includes(item.id));
  const rest = clamped
    .filter((item) => !fixed.includes(item.id))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  for (const item of rest) {
    const next = { ...item };
    for (let blocker = placed.find((p) => collides(p, next)); blocker; blocker = placed.find((p) => collides(p, next))) {
      next.y = blocker.y + blocker.h;
    }
    placed.push(next);
  }
  const order = new Map(items.map((item, i) => [item.id, i]));
  return placed.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}

/** Puts one widget at a new place or size and moves the others out of its way. */
export function moveItem<T extends DashboardItem>(items: T[], id: string, to: Partial<Rect>, columns: number): T[] {
  return settle(items.map((item) => (item.id === id ? { ...item, ...to } : item)), columns, [id]);
}

/** The rows the layout takes. */
export function layoutHeight(items: Rect[]): number {
  return items.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);
}

/**
 * The layout on a narrower grid: the widgets in reading order (top to bottom, then left to right),
 * each scaled to the narrow grid's share of its width, flowed into rows. With `columns` of 1 every
 * widget is full width and they stack.
 */
export function reflow<T extends DashboardItem>(items: T[], fullColumns: number, columns: number): T[] {
  const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const out: T[] = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const item of ordered) {
    const w = Math.min(columns, Math.max(1, Math.round((item.w * columns) / fullColumns)));
    if (x + w > columns) {
      x = 0;
      y += rowHeight;
      rowHeight = 0;
    }
    out.push({ ...item, x, y, w });
    x += w;
    rowHeight = Math.max(rowHeight, item.h);
  }
  const order = new Map(items.map((item, i) => [item.id, i]));
  return out.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}

/** Whether two layouts place the same widgets in the same places. */
export function sameLayout(a: DashboardItem[], b: DashboardItem[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item) => {
    const other = b.find((o) => o.id === item.id);
    return !!other && other.x === item.x && other.y === item.y && other.w === item.w && other.h === item.h;
  });
}
