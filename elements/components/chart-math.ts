/**
 * The maths behind `pf-chart`: chart data from a table, scales with round ticks, stacking and pie
 * arcs. No DOM.
 * @module elements/components/chart-math
 */
import { readTable } from './table-data';

export interface ChartSeries {
  name: string;
  /** One value per label; `null` where there is none (a gap in a line). */
  values: (number | null)[];
  /** Any CSS colour; default from `--pf-chart-<n>`. */
  color?: string;
}

export interface ChartData {
  labels: string[];
  series: ChartSeries[];
}

/** Chart data from a native table: the first column holds the labels, every other column is a series. */
export function chartDataFromTable(table: HTMLTableElement): ChartData & { caption: string } {
  const { caption, columns, rows, cells } = readTable(table);
  const [labelColumn, ...valueColumns] = columns;
  const head = table.querySelector(':scope > thead > tr') ?? table.querySelector('tr');
  const headings = head ? [...head.querySelectorAll<HTMLElement>(':scope > th, :scope > td')] : [];
  return {
    caption,
    // Labels as written (a date stays as the page wrote it).
    labels: labelColumn ? rows.map((row) => cells.get(row.id)?.get(labelColumn.key)?.textContent?.trim() ?? String(row[labelColumn.key] ?? '')) : [],
    series: valueColumns.map((column) => {
      const color = headings[columns.indexOf(column)]?.dataset.color;
      return {
        name: column.label,
        values: rows.map((row) => {
          const value = row[column.key];
          if (typeof value === 'number') return value;
          return null;
        }),
        ...(color ? { color } : {}),
      };
    }),
  };
}

/** A round step near `span / count`: 1, 2, 2.5 or 5 times a power of ten. */
export function niceStep(span: number, count: number): number {
  if (!(span > 0) || !(count > 0)) return 1;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

/**
 * A value scale covering `min` to `max` (and zero, unless `includeZero` is false), widened to round
 * ticks, about `count` of them.
 */
export function niceScale(min: number, max: number, count = 5, includeZero = true): Scale {
  let lo = Number.isFinite(min) ? min : 0;
  let hi = Number.isFinite(max) ? max : 0;
  if (includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (lo === hi) {
    // One value: give it room above (or below, for a negative).
    if (hi === 0) hi = 1;
    else if (hi > 0) lo = includeZero ? 0 : hi - Math.abs(hi) * 0.5;
    else hi = includeZero ? 0 : lo + Math.abs(lo) * 0.5;
    if (lo === hi) hi = lo + 1;
  }
  const step = niceStep(hi - lo, Math.max(1, count));
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) ticks.push(Number(value.toPrecision(12)));
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/** Maps a value in [min, max] onto [from, to]. */
export const project = (value: number, scale: Pick<Scale, 'min' | 'max'>, from: number, to: number): number =>
  scale.max === scale.min ? from : from + ((value - scale.min) / (scale.max - scale.min)) * (to - from);

/**
 * Stacked bounds per series and label: positives stack up from zero, negatives down, so a series'
 * segment is [start, end]. Missing values take no room.
 */
export function stack(series: readonly ChartSeries[], length: number): [number, number][][] {
  const up = new Array<number>(length).fill(0);
  const down = new Array<number>(length).fill(0);
  return series.map((s) =>
    Array.from({ length }, (_, i) => {
      const value = s.values[i] ?? 0;
      const base = value >= 0 ? up : down;
      const start = base[i];
      base[i] += value;
      return [start, base[i]] as [number, number];
    }),
  );
}

/** The lowest and highest value drawn: of the stacks when stacked. */
export function extent(series: readonly ChartSeries[], length: number, stacked: boolean): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  if (stacked) {
    for (const bounds of stack(series, length)) for (const [start, end] of bounds) {
      lo = Math.min(lo, start, end);
      hi = Math.max(hi, start, end);
    }
  } else {
    for (const s of series) for (const v of s.values) if (v !== null && Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  return lo <= hi ? [lo, hi] : [0, 0];
}

/** An SVG path for a pie or donut slice from angle `a0` to `a1` (radians, clockwise from 12 o'clock). */
export function arcPath(cx: number, cy: number, outer: number, inner: number, a0: number, a1: number): string {
  // A full circle can't be one arc: draw it as two halves.
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    const mid = a0 + Math.PI;
    return `${arcPath(cx, cy, outer, inner, a0, mid)} ${arcPath(cx, cy, outer, inner, mid, a0 + Math.PI * 2)}`;
  }
  const point = (r: number, a: number) => `${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const outerArc = `M${point(outer, a0)} A${outer} ${outer} 0 ${large} 1 ${point(outer, a1)}`;
  if (inner <= 0) return `${outerArc} L${cx} ${cy} Z`;
  return `${outerArc} L${point(inner, a1)} A${inner} ${inner} 0 ${large} 0 ${point(inner, a0)} Z`;
}

/** Each slice's start and end angle for these values (negatives and gaps take no room). */
export function pieAngles(values: readonly (number | null)[]): [number, number][] {
  const total = values.reduce<number>((sum, v) => sum + Math.max(0, v ?? 0), 0);
  let angle = 0;
  return values.map((v) => {
    const share = total > 0 ? Math.max(0, v ?? 0) / total : 0;
    const start = angle;
    angle += share * Math.PI * 2;
    return [start, angle];
  });
}

/** A line through the points, with a break at every missing value. */
export function linePath(points: readonly ({ x: number; y: number } | null)[]): string {
  let path = '';
  let pen = false;
  for (const p of points) {
    if (!p) {
      pen = false;
      continue;
    }
    path += `${pen ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)} `;
    pen = true;
  }
  return path.trim();
}

/** How many labels to skip between those shown so they don't overlap. */
export function labelEvery(count: number, room: number, labelWidth: number): number {
  if (count <= 1 || room <= 0) return 1;
  return Math.max(1, Math.ceil((count * labelWidth) / room));
}
