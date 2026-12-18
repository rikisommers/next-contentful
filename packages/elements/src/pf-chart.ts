import { css, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { PfComponent } from './component';
import {
  arcPath,
  chartDataFromTable,
  extent,
  labelEvery,
  linePath,
  niceScale,
  pieAngles,
  project,
  stack,
  type ChartData,
  type ChartSeries,
} from './chart-math';
import { chartColor, type ChartPalette } from './chart-palette';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { chart } from './messages/chart';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...chart };

export type ChartType = 'line' | 'area' | 'bar' | 'pie' | 'donut';
export type ChartLegend = 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'none';
export type ChartHeight = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto';
export type ChartStatus = 'good' | 'warning' | 'bad' | 'unreachable';
export type ChartLabelFormat = 'date' | 'time' | 'datetime' | 'month';
export type ChartPoints = 'auto' | 'always' | 'none';

/** A reference line across the plot: one value, or one per label (a varying limit). */
export interface ChartThreshold {
  label: string;
  value: number | (number | null)[];
  color?: string;
  /** Dashed (the default) or, with `false`, solid. */
  dashed?: boolean;
  /** Steps between per-label values instead of sloping. */
  stepped?: boolean;
}

/** Health colours for `status`: good, warning, bad, unreachable (from the status palette's tokens). */
const STATUS: Record<ChartStatus, string> = {
  good: 'var(--chart-status-1, #a0de1e)',
  warning: 'var(--chart-status-2, #ffc107)',
  bad: 'var(--chart-status-3, #f44336)',
  unreachable: 'var(--chart-status-4, #dfdfdf)',
};
export const statusColor = (status: ChartStatus): string => `var(--pf-chart-status-${status}, ${STATUS[status]})`;

/** Approximate width of a 12px label, for laying out the axes before anything is drawn. */
const textWidth = (text: string): number => text.length * 6.6 + 4;

/** Whether a label reads as a date (ISO 8601, or a year and month). */
const parseDate = (label: string): Date | null => {
  if (!/^\d{4}-\d{2}/.test(label)) return null;
  const date = new Date(label);
  return Number.isNaN(date.getTime()) ? null : date;
};


interface Item {
  name: string;
  color: string;
  /** The series' index in `data.series` (or the label's, for pies). */
  index: number;
}

/**
 * @category Data Visualization
 * @description A chart, self-contained and drawn in SVG with no dependency: line, area, bar (grouped,
 * stacked or horizontal), pie and donut, or a sparkline. The page writes a native `<table>` as its
 * content, so the numbers are in the server HTML (and stay readable without the script); the first
 * column holds the labels and each other column is a series. Or set `data` from script.
 *
 * Pointing at the chart shows a tooltip with the values at that label (or slice). The chart is one
 * Tab stop: arrow keys move from label to label and the values are announced; Home and End jump;
 * Enter selects (`pf-select-point`). The legend's buttons show and hide series. Screen readers also get the
 * data as a table. Colours come from the chart palette tokens (`palette`: `--chart-categorical-1` …),
 * overridden one by one with `--pf-chart-1` …, or a series' `color` (`data-color` on its `<th>`). The
 * axes, labels and tooltip read the chart tokens too (`--chart-axis-line`, `--chart-label`,
 * `--chart-title`, `--chart-tooltip-bg`, `-title`, `-body`).
 * @slot - A `<table>`: labels in the first column, one series per other column (not rendered).
 * @prop type - `line`, `area`, `bar` (default), `pie` or `donut`.
 * @prop data - `{ labels, series: [{ name, values, color? }] }`. Read from the table; set it to replace it.
 * @prop label - The chart's name (default: the table's caption).
 * @prop stacked - Stacks the series (bar and area).
 * @prop horizontal - Bars run across, labels down the side.
 * @prop legend - `auto` (default: shown for more than one series, and for pies), `top`, `bottom` or `none`.
 * @prop sparkline - A small line with no axes, legend or tooltip.
 * @prop palette - The series colours: `categorical` (default; distinct hues, toned past ten), `sequential`
 * (one hue, light to dark), `events` (critical, warning, healthy), `alert` (healthy, warning, critical,
 * unknown) or `status` (online, warning, offline, unknown, provisioning). Reflected.
 * @prop hideGrid - No grid lines (`hide-grid`).
 * @prop yMin, yMax - Fix the value axis (`y-min`, `y-max`); default from the data, from zero.
 * @prop currency - An ISO code: values shown as money. `unit` is written after values (`%`, `ms`). `decimals` caps the decimals.
 * @prop thresholds - Reference lines (`ChartThreshold[]`: `{ label, value, color?, dashed?, stepped? }`;
 *   `value` one number, or one per label); JSON in the attribute. Shown in the legend and the data table.
 * @prop height - `xs`, `sm`, `md`, `lg`, `xl` or `auto` (fills its container); default `--pf-chart-height`.
 * @prop status - `good`, `warning`, `bad` or `unreachable`: every series in that health colour (sparklines).
 * @prop labelFormat - ISO date labels shown as `date`, `time`, `datetime` or `month` (`label-format`),
 *   in the page's language.
 * @prop xMin, xMax - With date labels, only the labels in this range are drawn (`x-min`, `x-max`, ISO).
 * @prop points - Dots on lines: `auto` (default: up to 24 labels), `always` or `none`.
 * @prop centerValue, centerText - A donut's middle: the value (`center-value`, default the total) and
 *   a line under it (`center-text`).
 * @prop cutout - A donut's hole, as a percentage of its radius (default 60).
 * @prop segmentGap - The gap between slices in px (`segment-gap`, default 2).
 * @event pf-select-point - A label (or slice) was chosen: `{ index, label, values: [{ series, value }] }`. Bubbles.
 * @event pf-toggle-series - A series was shown or hidden: `{ series, visible }`. Bubbles.
 * @csspart plot, legend, tooltip
 * @cssprop --pf-chart-height - Its height (default 16rem; 2.5rem for a sparkline).
 * @cssprop --pf-chart-1 - … `--pf-chart-10`: override the palette's colours one by one.
 * @cssprop --pf-chart-status-good - … `-warning`, `-bad`, `-unreachable`: the `status` colours.
 * @cssprop --pf-chart-point-radius - Dot radius (3px); `--pf-chart-point-active-radius` (5px), `--pf-chart-point-border` and `--pf-chart-point-border-width` (2px).
 */
export class PfChart extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'data';

  static override properties = {
    type: { type: String, reflect: true },
    label: { type: String },
    stacked: { type: Boolean, reflect: true },
    horizontal: { type: Boolean, reflect: true },
    legend: { type: String, reflect: true },
    sparkline: { type: Boolean, reflect: true },
    palette: { type: String, reflect: true },
    hideGrid: { type: Boolean, attribute: 'hide-grid' },
    yMin: { type: Number, attribute: 'y-min' },
    yMax: { type: Number, attribute: 'y-max' },
    currency: { type: String },
    unit: { type: String },
    decimals: { type: Number },
    thresholds: { type: Array },
    height: { type: String, reflect: true },
    status: { type: String, reflect: true },
    labelFormat: { type: String, attribute: 'label-format' },
    xMin: { type: String, attribute: 'x-min' },
    xMax: { type: String, attribute: 'x-max' },
    points: { type: String },
    centerValue: { type: String, attribute: 'center-value' },
    centerText: { type: String, attribute: 'center-text' },
    cutout: { type: Number },
    segmentGap: { type: Number, attribute: 'segment-gap' },
    _width: { state: true },
    _height: { state: true },
    _active: { state: true },
    _hidden: { state: true },
    _pointer: { state: true },
    _announcement: { state: true },
  };
  declare type: ChartType;
  declare label: string | undefined;
  declare stacked: boolean;
  declare horizontal: boolean;
  declare legend: ChartLegend;
  declare sparkline: boolean;
  declare palette: ChartPalette;
  declare hideGrid: boolean;
  declare yMin: number | undefined;
  declare yMax: number | undefined;
  declare currency: string | undefined;
  declare unit: string | undefined;
  declare decimals: number | undefined;
  declare thresholds: ChartThreshold[];
  declare height: ChartHeight | undefined;
  declare status: ChartStatus | undefined;
  declare labelFormat: ChartLabelFormat | undefined;
  declare xMin: string | undefined;
  declare xMax: string | undefined;
  declare points: ChartPoints;
  declare centerValue: string | undefined;
  declare centerText: string | undefined;
  declare cutout: number;
  declare segmentGap: number;
  declare _width: number;
  declare _height: number;
  /** The label (or slice) index pointed at or reached by keys; -1 for none. */
  declare _active: number;
  /** Names of the hidden series (or, for pies, labels). */
  declare _hidden: Set<string>;
  /** Where the tooltip goes, in the plot's pixels; null to follow the active label. */
  declare _pointer: { x: number; y: number } | null;
  declare _announcement: string;

  static override styles = css`
    :host {
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: block;
      font-size: 0.75rem;
      height: var(--pf-chart-height, 16rem);
      position: relative;
    }
    :host([sparkline]) { height: var(--pf-chart-height, 2.5rem); }
    :host([height='xs']) { height: 70px; }
    :host([height='sm']) { height: 160px; }
    :host([height='md']) { height: 235px; }
    :host([height='lg']) { height: 330px; }
    :host([height='xl']) { height: 440px; }
    :host([height='auto']) { height: 100%; }
    :host([sparkline][height='xs']) { height: 40px; }
    :host([sparkline][height='sm']) { height: 70px; }
    :host([sparkline][height='md']) { height: 120px; }
    :host([sparkline][height='lg']) { height: 180px; }
    .frame { display: flex; flex-direction: column; gap: 0.5rem; height: 100%; }
    .frame.side { flex-direction: row; }
    .frame.side .legend { align-content: center; flex-direction: column; flex-wrap: nowrap; justify-content: center; }
    .frame.side .plot { min-width: 0; }
    .legend .item { align-items: center; display: inline-flex; gap: 0.375rem; padding: 0.125rem 0.25rem; }
    .rule { border-top: 2px dashed; display: inline-block; width: 0.875rem; }
    .rule.solid { border-top-style: solid; }
    .threshold { fill: none; stroke-width: 1.5; }
    .threshold.dashed { stroke-dasharray: 5 4; }
    .threshold-label { font-size: 0.6875rem; }
    .center-text { fill: var(--subtext-color, currentColor); font-size: 0.75rem; }
    :host([sparkline]) .frame { gap: 0; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .plot { flex: 1 1 auto; min-height: 0; position: relative; }
    .plot:focus-visible { border-radius: 0.25rem; outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    svg { display: block; height: 100%; overflow: visible; width: 100%; }
    .grid line { stroke: color-mix(in srgb, var(--chart-axis-line, color-mix(in srgb, currentColor 24%, transparent)) 50%, transparent); }
    .axis line { stroke: var(--chart-axis-line, color-mix(in srgb, currentColor 35%, transparent)); }
    text { fill: var(--chart-label, var(--token-text-muted, var(--subtext-color, currentColor))); font: inherit; }
    .guide { stroke: color-mix(in srgb, currentColor 40%, transparent); stroke-dasharray: 3 3; }
    .line { fill: none; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2; }
    :host([sparkline]) .line { stroke-width: 1.5; }
    .area { opacity: 0.18; }
    :host([stacked]) .area { opacity: 0.55; }
    .dot {
      r: var(--pf-chart-point-radius, 3px);
      stroke: var(--pf-chart-point-border, var(--token-surface-background, var(--body-background-color, Canvas)));
      stroke-width: var(--pf-chart-point-border-width, 2px);
    }
    .dot.on { r: var(--pf-chart-point-active-radius, 5px); }
    .bar, .slice { transition: opacity var(--duration-fast, 0.2s); }
    .dim { opacity: 0.35; }
    .slice { stroke: var(--token-surface-background, var(--body-background-color, Canvas)); stroke-width: 2; }
    .center-value { fill: var(--chart-title, var(--token-text-foreground, var(--text-color, currentColor))); font-size: 1.25rem; font-weight: 600; }
    .draw { animation: draw var(--duration-slow, 0.8s) var(--ease-out-cubic, ease-out) both; stroke-dasharray: 1; }
    .grow { animation: grow var(--duration-normal, 0.5s) var(--ease-out-cubic, ease-out) both; transform-box: fill-box; }
    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes grow { from { opacity: 0; scale: var(--_from, 1 0); } }
    .legend { display: flex; flex-wrap: wrap; gap: 0.25rem 0.75rem; justify-content: center; }
    .legend button {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      padding: 0.125rem 0.25rem;
    }
    .legend button:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    .legend button:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .legend button[aria-pressed='false'] { opacity: 0.45; text-decoration: line-through; }
    .swatch { border-radius: 2px; display: inline-block; height: 0.625rem; width: 0.625rem; }
    .tooltip {
      background: var(--chart-tooltip-bg, var(--token-surface-1, var(--surface1, Canvas)));
      border: 1px solid color-mix(in srgb, var(--chart-tooltip-body, var(--token-text-foreground, var(--text-color, currentColor))) 15%, transparent);
      border-radius: 0.375rem;
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.15);
      color: var(--chart-tooltip-body, var(--token-text-foreground, var(--text-color, inherit)));
      left: 0;
      min-width: 7rem;
      padding: 0.375rem 0.5rem;
      pointer-events: none;
      position: absolute;
      top: 0;
      white-space: nowrap;
      z-index: 2;
    }
    .tooltip strong { color: var(--chart-tooltip-title, inherit); display: block; margin-bottom: 0.25rem; }
    .tooltip div { align-items: center; display: flex; gap: 0.375rem; }
    .tooltip .value { font-variant-numeric: tabular-nums; font-weight: 600; margin-left: auto; padding-left: 0.75rem; }
    @media (prefers-reduced-motion: reduce) {
      .draw, .grow { animation: none; }
      .bar, .slice { transition: none; }
    }
  `;

  #observer: MutationObserver | null = null;
  #resize: ResizeObserver | null = null;
  #fromScript = false;
  /** The data as given. */
  #raw: ChartData = { labels: [], series: [] };
  /** What's drawn: the data, cut to `x-min`…`x-max`. */
  #data: ChartData = { labels: [], series: [] };
  #caption = '';

  constructor() {
    super();
    this.type = 'bar';
    this.palette = 'categorical';
    this.stacked = false;
    this.horizontal = false;
    this.legend = 'auto';
    this.sparkline = false;
    this.hideGrid = false;
    this.thresholds = [];
    this.points = 'auto';
    this.cutout = 60;
    this.segmentGap = 2;
    this._width = 0;
    this._height = 0;
    this._active = -1;
    this._hidden = new Set();
    this._pointer = null;
    this._announcement = '';
  }

  /** The labels and series. Setting them from script stops the element reading the page's table. */
  get data(): ChartData {
    return this.#raw;
  }
  set data(data: ChartData) {
    this.#fromScript = true;
    this.#setData(data);
  }

  #setData(data: ChartData): void {
    const old = this.#raw;
    this.#raw = data;
    this.#data = this.#cut(data);
    this._active = -1;
    this.requestUpdate('data', old);
  }

  /** The labels (and their values) inside `x-min`…`x-max`, when the labels are dates. */
  #cut(data: ChartData): ChartData {
    const min = this.xMin ? parseDate(this.xMin) : null;
    const max = this.xMax ? parseDate(this.xMax) : null;
    if (!min && !max) return data;
    const keep = data.labels.map((label) => {
      const date = parseDate(label);
      return !date || ((!min || date >= min) && (!max || date <= max));
    });
    return {
      labels: data.labels.filter((_, i) => keep[i]),
      series: data.series.map((s) => ({ ...s, values: s.values.filter((_, i) => keep[i]) })),
    };
  }

  /** A label as shown: ISO dates formatted with `label-format`. */
  labelText(label: string): string {
    if (!this.labelFormat) return label;
    const date = parseDate(label);
    if (!date) return label;
    const lang = this.#i18n.lang;
    const options: Intl.DateTimeFormatOptions =
      this.labelFormat === 'time' ? { hour: 'numeric', minute: '2-digit' }
        : this.labelFormat === 'datetime' ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
          : this.labelFormat === 'month' ? { month: 'short', year: 'numeric' }
            : { month: 'short', day: 'numeric' };
    try {
      return new Intl.DateTimeFormat(lang, options).format(date);
    } catch {
      return label;
    }
  }

  /** Each threshold's value at a label, or null. */
  #thresholdAt(t: ChartThreshold, index: number): number | null {
    const value = Array.isArray(t.value) ? t.value[index] : t.value;
    return value === null || value === undefined || !Number.isFinite(value) ? null : value;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#resize?.disconnect();
    this.#resize = null;
  }

  protected override firstUpdated(): void {
    const plot = this.renderRoot.querySelector<HTMLElement>('.plot');
    if (!plot || typeof ResizeObserver === 'undefined') return;
    this.#resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      this._width = Math.round(width);
      this._height = Math.round(height);
    });
    this.#resize.observe(plot);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('type')) this._hidden = new Set();
    if (changed.has('xMin') || changed.has('xMax')) {
      this.#data = this.#cut(this.#raw);
      this._active = -1;
    }
  }

  #read(): void {
    if (this.#fromScript) return;
    const table = this.querySelector(':scope > table');
    if (!table) return;
    const { caption, ...data } = chartDataFromTable(table as HTMLTableElement);
    this.#caption = caption;
    this.#setData(data);
  }

  /** Colour `index` of `count` from the palette. */
  #colorAt(index: number, count: number): string {
    if (this.status && this.status in STATUS) return statusColor(this.status);
    return chartColor(this.palette, index, count);
  }

  get #isPie(): boolean {
    return this.type === 'pie' || this.type === 'donut';
  }

  /** The legend's entries: the series, or for pies the labels. */
  get #items(): Item[] {
    const { labels, series } = this.#data;
    if (this.#isPie) return labels.map((name, index) => ({ name, index, color: this.#colorAt(index, labels.length) }));
    return series.map((s, index) => ({ name: s.name, index, color: s.color ?? this.#colorAt(index, series.length) }));
  }

  get #visibleSeries(): (ChartSeries & { color: string; index: number })[] {
    return this.#data.series
      .map((s, index) => ({ ...s, color: s.color ?? this.#colorAt(index, this.#data.series.length), index }))
      .filter((s) => this.#isPie || !this._hidden.has(s.name));
  }

  /** Formats a value; `short` for axis ticks (compact notation). */
  format(value: number | null | undefined, short = false): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return '–';
    const options: Intl.NumberFormatOptions = {
      maximumFractionDigits: this.decimals ?? (short ? 1 : 2),
      ...(short && Math.abs(value) >= 10000 ? { notation: 'compact' } : {}),
      ...(this.currency ? { style: 'currency', currency: this.currency } : {}),
    };
    let text: string;
    try {
      text = new Intl.NumberFormat(this.#i18n.lang, options).format(value);
    } catch {
      text = String(value);
    }
    return this.unit ? `${text}${/^[%‰]/.test(this.unit) ? '' : ' '}${this.unit}` : text;
  }

  #emit(type: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
  }

  #toggle(item: Item): void {
    const hidden = new Set(this._hidden);
    const visible = hidden.has(item.name);
    if (visible) hidden.delete(item.name);
    else {
      // Keep at least one showing.
      if (this.#items.filter((i) => !hidden.has(i.name)).length <= 1) return;
      hidden.add(item.name);
    }
    this._hidden = hidden;
    this.#emit('pf-toggle-series', { series: item.name, visible });
  }

  /** What's at a label (or slice), for the tooltip, the announcement and `pf-select`. */
  #valuesAt(index: number): { series: string; value: number | null; color: string }[] {
    if (this.#isPie) {
      const first = this.#data.series[0];
      return first ? [{ series: first.name, value: first.values[index] ?? null, color: this.#colorAt(index, this.#data.labels.length) }] : [];
    }
    return this.#visibleSeries.map((s) => ({ series: s.name, value: s.values[index] ?? null, color: s.color }));
  }

  #describe(index: number): string {
    const label = this.labelText(this.#data.labels[index] ?? '');
    const values = this.#valuesAt(index);
    if (this.#isPie) {
      const share = this.#pieShare(index);
      return `${label}: ${this.format(values[0]?.value)}${share !== null ? `, ${Math.round(share * 100)}%` : ''}`;
    }
    const limits = (this.thresholds ?? [])
      .map((t) => [t.label, this.#thresholdAt(t, index)] as const)
      .filter(([, v]) => v !== null)
      .map(([name, v]) => `${name} ${this.format(v)}`);
    return `${label}: ${values.map((v) => (values.length > 1 ? `${v.series} ${this.format(v.value)}` : this.format(v.value))).join(', ')}${limits.length ? ` (${limits.join(', ')})` : ''}`;
  }

  #pieShare(index: number): number | null {
    const values = this.#data.series[0]?.values ?? [];
    const total = values.reduce<number>((sum, v, i) => sum + (this._hidden.has(this.#data.labels[i]) ? 0 : Math.max(0, v ?? 0)), 0);
    const value = values[index];
    return total > 0 && value !== null && value !== undefined ? Math.max(0, value) / total : null;
  }

  /** Indexes that can be reached: every label, or the shown slices. */
  get #reachable(): number[] {
    const all = this.#data.labels.map((_, i) => i);
    return this.#isPie ? all.filter((i) => !this._hidden.has(this.#data.labels[i])) : all;
  }

  #onKeydown = (event: KeyboardEvent): void => {
    const reachable = this.#reachable;
    if (!reachable.length) return;
    const at = reachable.indexOf(this._active);
    let next: number | undefined;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = reachable[at < 0 ? 0 : Math.min(reachable.length - 1, at + 1)];
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = reachable[at < 0 ? reachable.length - 1 : Math.max(0, at - 1)];
        break;
      case 'Home':
        next = reachable[0];
        break;
      case 'End':
        next = reachable[reachable.length - 1];
        break;
      case 'Enter':
      case ' ':
        if (this._active >= 0) {
          event.preventDefault();
          this.#select(this._active);
        }
        return;
      case 'Escape':
        if (this._active >= 0) {
          event.preventDefault();
          this._active = -1;
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    this._pointer = null;
    this._active = next;
    this._announcement = this.#describe(next);
  };

  #select(index: number): void {
    this.#emit('pf-select-point', {
      index,
      label: this.#data.labels[index],
      values: this.#valuesAt(index).map(({ series, value }) => ({ series, value })),
    });
  }

  #onPointerMove = (event: PointerEvent): void => {
    if (this.sparkline) return;
    const plot = event.currentTarget as HTMLElement;
    const rect = plot.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const index = this.#indexAt(x, y);
    this._active = index;
    this._pointer = index >= 0 ? { x, y } : null;
  };

  #onPointerLeave = (): void => {
    if (this.sparkline) return;
    this._active = -1;
    this._pointer = null;
  };

  #onClick = (): void => {
    if (this._active >= 0) this.#select(this._active);
  };

  // Layout, kept from the last render for hit testing.
  #layout = { left: 0, top: 0, right: 0, bottom: 0, band: 0, cx: 0, cy: 0, outer: 0, inner: 0 };

  #indexAt(x: number, y: number): number {
    const n = this.#data.labels.length;
    if (!n) return -1;
    const { left, top, right, bottom, band, cx, cy, outer, inner } = this.#layout;
    if (this.#isPie) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      if (r > outer || r < inner) return -1;
      let angle = Math.atan2(dx, -dy);
      if (angle < 0) angle += Math.PI * 2;
      const angles = pieAngles(this.#pieValues);
      return angles.findIndex(([a0, a1]) => a1 > a0 && angle >= a0 && angle < a1);
    }
    if (x < left || x > right || y < top || y > bottom) return -1;
    const offset = this.horizontal ? y - top : x - left;
    return Math.min(n - 1, Math.max(0, Math.floor(offset / band)));
  }

  get #pieValues(): (number | null)[] {
    const values = this.#data.series[0]?.values ?? [];
    return values.map((v, i) => (this._hidden.has(this.#data.labels[i]) ? 0 : v));
  }

  protected override render() {
    const label = this.label ?? this.#caption;
    const legendAt = this.sparkline || this.legend === 'none'
      ? null
      : this.legend === 'auto'
        ? (this.#isPie || this.#data.series.length > 1 || this.thresholds?.length ? 'bottom' : null)
        : this.legend;
    const side = legendAt === 'left' || legendAt === 'right';
    const n = this.#data.labels.length;
    const t = this.#i18n.t;
    const names = { line: t.chartLine, area: t.chartArea, bar: t.chartBar, pie: t.chartPie, donut: t.chartDonut };
    const summary = [
      names[this.type] ?? t.chartBar,
      n ? this.#i18n.plural(n, t.chartLabelsOne, t.chartLabelsOther) : '',
      !this.#isPie && this.#data.series.length > 1 ? format(t.chartSeriesCount, { n: this.#data.series.length }) : '',
    ].filter(Boolean).join(t.listSeparator);
    return html`<div class="frame ${side ? 'side' : ''}">
      ${legendAt === 'top' || legendAt === 'left' ? this.#renderLegend() : nothing}
      <div class="plot" part="plot" tabindex=${this.sparkline ? nothing : '0'} role="img"
        aria-label=${label ? `${label}. ${summary}` : summary}
        aria-roledescription="chart"
        @keydown=${this.#onKeydown} @pointermove=${this.#onPointerMove} @pointerleave=${this.#onPointerLeave} @click=${this.#onClick}
        @blur=${() => { this._active = -1; }}>
        ${this._width > 0 && this._height > 0 ? this.#renderPlot() : nothing}
        ${this.#renderTooltip()}
      </div>
      ${legendAt === 'bottom' || legendAt === 'right' ? this.#renderLegend() : nothing}
      </div>
      ${this.#renderDataTable(label)}
      <span class="sr" role="status">${this._announcement}</span>
    `;
  }

  #renderLegend(): TemplateResult {
    return html`<div class="legend" part="legend" role="group" aria-label=${this.#i18n.t.series}>
      ${this.#items.map((item) => html`<button type="button" aria-pressed=${String(!this._hidden.has(item.name))} @click=${() => this.#toggle(item)}>
        <span class="swatch" style="background:${item.color}"></span>${this.#isPie ? this.labelText(item.name) : item.name}</button>`)}
      ${this.#isPie ? nothing : (this.thresholds ?? []).map((t) => html`<span class="item"><span class="rule ${t.dashed === false ? 'solid' : ''}"
        style="color:${t.color ?? 'var(--subtext-color, currentColor)'}"></span>${t.label}</span>`)}
    </div>`;
  }

  #renderDataTable(label: string): TemplateResult {
    const { labels, series } = this.#data;
    const limits = this.#isPie ? [] : this.thresholds ?? [];
    return html`<table class="sr">
      ${label ? html`<caption>${label}</caption>` : nothing}
      <thead><tr><td></td>${series.map((s) => html`<th scope="col">${s.name}</th>`)}${limits.map((t) => html`<th scope="col">${t.label}</th>`)}</tr></thead>
      <tbody>${labels.map((l, i) => html`<tr><th scope="row">${this.labelText(l)}</th>${series.map((s) => html`<td>${this.format(s.values[i])}</td>`)}${limits.map((t) => html`<td>${this.format(this.#thresholdAt(t, i))}</td>`)}</tr>`)}</tbody>
    </table>`;
  }

  #renderTooltip(): TemplateResult | typeof nothing {
    const index = this._active;
    if (index < 0 || this.sparkline || !this._width) return nothing;
    const values = this.#valuesAt(index);
    const share = this.#isPie ? this.#pieShare(index) : null;
    // Place it beside the pointer, or above the active label when reached by keys; keep it inside the plot.
    const { left, top, band, cx, cy } = this.#layout;
    const anchor = this._pointer ?? (this.#isPie
      ? { x: cx, y: cy }
      : this.horizontal
        ? { x: left + 8, y: top + band * (index + 0.5) }
        : { x: left + band * (index + 0.5), y: top });
    const width = 160;
    const x = Math.min(Math.max(0, anchor.x + 12), Math.max(0, this._width - width));
    const y = Math.max(0, anchor.y + 12);
    return html`<div class="tooltip" part="tooltip" aria-hidden="true" style="translate:${x}px ${y}px">
      <strong>${this.labelText(this.#data.labels[index])}</strong>
      ${values.map((v) => html`<div><span class="swatch" style="background:${v.color}"></span>${this.#isPie ? nothing : v.series}
        <span class="value">${this.format(v.value)}${share !== null ? ` (${Math.round(share * 100)}%)` : ''}</span></div>`)}
    </div>`;
  }

  #renderPlot(): TemplateResult {
    return this.#isPie ? this.#renderPie() : this.#renderCartesian();
  }

  #renderPie(): TemplateResult {
    const w = this._width;
    const h = this._height;
    const outer = Math.max(0, Math.min(w, h) / 2 - 4);
    const cut = Number.isFinite(this.cutout) ? Math.min(95, Math.max(0, this.cutout)) : 60;
    const inner = this.type === 'donut' ? outer * (cut / 100) : 0;
    const cx = w / 2;
    const cy = h / 2;
    this.#layout = { ...this.#layout, cx, cy, outer, inner };
    const values = this.#pieValues;
    const angles = pieAngles(values);
    const total = values.reduce<number>((sum, v) => sum + Math.max(0, v ?? 0), 0);
    return html`<svg aria-hidden="true" viewBox="0 0 ${w} ${h}">
      ${angles.map(([a0, a1], i) => {
        if (a1 <= a0) return nothing;
        const active = i === this._active;
        const mid = (a0 + a1) / 2;
        const shift = active ? 4 : 0;
        return svg`<path class="slice grow ${this._active >= 0 && !active ? 'dim' : ''}" fill=${this.#colorAt(i, values.length)}
          style="--_from: 0.9; transform-origin: center; stroke-width: ${Math.max(0, this.segmentGap ?? 2)}px; translate: ${(Math.sin(mid) * shift).toFixed(2)}px ${(-Math.cos(mid) * shift).toFixed(2)}px"
          d=${arcPath(cx, cy, outer, inner, a0, a1)}></path>`;
      })}
      ${this.type === 'donut'
        ? svg`<text class="center-value" x=${cx} y=${this.centerText ? cy - 8 : cy} text-anchor="middle" dominant-baseline="central">${this.centerValue ?? this.format(total, true)}</text>
          ${this.centerText ? svg`<text class="center-text" x=${cx} y=${cy + 12} text-anchor="middle" dominant-baseline="central">${this.centerText}</text>` : nothing}`
        : nothing}
    </svg>`;
  }

  #renderCartesian(): TemplateResult {
    const { labels } = this.#data;
    const series = this.#visibleSeries;
    const n = labels.length;
    const w = this._width;
    const h = this._height;
    const spark = this.sparkline;
    const horizontal = this.horizontal && this.type === 'bar';
    const stacked = this.stacked && this.type !== 'line';
    let [lo, hi] = extent(series, n, stacked);
    const limits = this.thresholds ?? [];
    for (const t of limits) for (let i = 0; i < n; i++) {
      const value = this.#thresholdAt(t, i);
      if (value === null) continue;
      if (series.length) {
        lo = Math.min(lo, value);
        hi = Math.max(hi, value);
      }
    }
    const valueRoom = horizontal ? w : h;
    const scale = niceScale(this.yMin ?? lo, this.yMax ?? hi, Math.max(2, Math.floor(valueRoom / (horizontal ? 90 : 48))), !spark || this.type !== 'line');
    if (spark && this.type === 'line') {
      // A sparkline's line spans the data, not round ticks.
      scale.min = this.yMin ?? lo;
      scale.max = this.yMax ?? hi;
      if (scale.min === scale.max) scale.max = scale.min + 1;
    }
    const tickLabels = scale.ticks.map((t) => this.format(t, true));
    const shown = labels.map((l) => this.labelText(l));
    const labelWidth = Math.max(0, ...shown.map(textWidth));
    const left = spark ? 1 : horizontal ? Math.min(labelWidth + 8, w * 0.35) : Math.max(...tickLabels.map(textWidth)) + 8;
    const right = w - (spark ? 1 : horizontal ? textWidth(tickLabels[tickLabels.length - 1] ?? '') / 2 + 2 : 8);
    const top = spark ? 3 : 8;
    const bottom = h - (spark ? 3 : 22);
    const categoryRoom = horizontal ? bottom - top : right - left;
    const band = n ? categoryRoom / n : 0;
    this.#layout = { ...this.#layout, left, top, right, bottom, band };
    // The value axis: y up (or x across, for horizontal bars).
    const v = (value: number) => (horizontal ? project(value, scale, left, right) : project(value, scale, bottom, top));
    const c = (index: number) => (horizontal ? top : left) + band * (index + 0.5);
    const zero = v(Math.min(Math.max(0, scale.min), scale.max));
    const active = this._active;

    const grid = this.hideGrid || spark
      ? nothing
      : svg`<g class="grid">${scale.ticks.map((t) =>
          horizontal
            ? svg`<line x1=${v(t)} x2=${v(t)} y1=${top} y2=${bottom}></line>`
            : svg`<line x1=${left} x2=${right} y1=${v(t)} y2=${v(t)}></line>`)}</g>`;

    const every = labelEvery(n, categoryRoom, horizontal ? 16 : labelWidth + 6);
    const axes = spark
      ? nothing
      : svg`<g class="axis">
          ${horizontal
            ? svg`<line x1=${zero} x2=${zero} y1=${top} y2=${bottom}></line>`
            : svg`<line x1=${left} x2=${right} y1=${zero} y2=${zero}></line>`}
        </g>
        <g>${scale.ticks.map((t, i) =>
          horizontal
            ? svg`<text x=${v(t)} y=${h - 4} text-anchor="middle">${tickLabels[i]}</text>`
            : svg`<text x=${left - 6} y=${v(t)} text-anchor="end" dominant-baseline="central">${tickLabels[i]}</text>`)}</g>
        <g>${labels.map((l, i) =>
          i % every !== 0
            ? nothing
            : horizontal
              ? svg`<text x=${left - 6} y=${c(i)} text-anchor="end" dominant-baseline="central">${shown[i] ?? l}</text>`
              : svg`<text x=${c(i)} y=${h - 4} text-anchor="middle">${shown[i] ?? l}</text>`)}</g>`;

    const guide = active >= 0 && this.type !== 'bar'
      ? svg`<line class="guide" x1=${c(active)} x2=${c(active)} y1=${top} y2=${bottom}></line>`
      : nothing;

    let marks: unknown;
    if (this.type === 'bar') {
      const group = band * 0.72;
      const bounds = stacked ? stack(series, n) : null;
      const each = stacked ? group : group / Math.max(1, series.length);
      marks = series.map((s, si) => svg`<g fill=${s.color}>${s.values.slice(0, n).map((value, i) => {
        if (value === null) return nothing;
        const [from, to] = bounds ? bounds[si][i] : [0, value];
        const a = v(from);
        const b = v(to);
        const offset = c(i) - group / 2 + (stacked ? 0 : each * si);
        const length = Math.abs(b - a);
        const dim = active >= 0 && active !== i ? 'dim' : '';
        return horizontal
          ? svg`<rect class="bar grow ${dim}" style="--_from: 0 1; transform-origin: ${value >= 0 ? 'left' : 'right'}" x=${Math.min(a, b)} y=${offset} width=${length} height=${Math.max(1, each - 1)} rx="2"></rect>`
          : svg`<rect class="bar grow ${dim}" style="--_from: 1 0; transform-origin: ${value >= 0 ? 'bottom' : 'top'}" x=${offset} y=${Math.min(a, b)} width=${Math.max(1, each - 1)} height=${length} rx="2"></rect>`;
      })}</g>`);
    } else {
      const bounds = stacked ? stack(series, n) : null;
      marks = series.map((s, si) => {
        const point = (i: number, end: 0 | 1 = 1) => {
          const value = s.values[i];
          if (value === null || value === undefined) return null;
          const y = bounds ? bounds[si][i][end] : end ? value : Math.max(scale.min, Math.min(0, scale.max));
          return { x: c(i), y: v(y) };
        };
        const tops = labels.map((_, i) => point(i));
        const line = linePath(tops);
        let area: unknown = nothing;
        if (this.type === 'area') {
          // Fill between the line and its base (zero, or the series below when stacked), per unbroken run.
          const runs: number[][] = [];
          labels.forEach((_, i) => {
            if (!tops[i]) return;
            if (i === 0 || !tops[i - 1]) runs.push([]);
            runs[runs.length - 1].push(i);
          });
          area = runs.map((run) => {
            const upper = run.map((i) => tops[i]!);
            const lower = run.map((i) => point(i, 0)!).reverse();
            return svg`<path class="area" fill=${s.color} d=${`${linePath(upper)} L${linePath(lower).slice(1)} Z`}></path>`;
          });
        }
        const showDots = this.points === 'always' || (this.points !== 'none' && n <= 24);
        const dots = spark && this.points !== 'always' ? nothing : tops.map((p, i) => (p && (i === active || showDots)
          ? svg`<circle class="dot ${i === active ? 'on' : ''}" fill=${s.color} cx=${p.x} cy=${p.y} r=${i === active ? 5 : 3}></circle>`
          : nothing));
        return svg`<g>${area}<path class="line draw" pathLength="1" stroke=${s.color} d=${line}></path>${dots}</g>`;
      });
    }

    // Reference lines: across at a value, or through one value per label (sloping or stepped).
    const rules = series.length ? limits.map((t) => {
      const color = t.color ?? 'var(--subtext-color, currentColor)';
      const dashed = t.dashed === false ? '' : 'dashed';
      if (!Array.isArray(t.value)) {
        const at = v(t.value);
        return horizontal
          ? svg`<g class="rule-mark"><line class="threshold ${dashed}" stroke=${color} x1=${at} x2=${at} y1=${top} y2=${bottom}></line>
              ${spark ? nothing : svg`<text class="threshold-label" x=${at + 4} y=${top + 10} style="fill:${color}">${t.label}</text>`}</g>`
          : svg`<g class="rule-mark"><line class="threshold ${dashed}" stroke=${color} x1=${left} x2=${right} y1=${at} y2=${at}></line>
              ${spark ? nothing : svg`<text class="threshold-label" x=${right} y=${at - 4} text-anchor="end" style="fill:${color}">${t.label}</text>`}</g>`;
      }
      if (horizontal) return nothing;
      let d = '';
      let last: { x: number; y: number } | null = null;
      for (let i = 0; i < n; i++) {
        const value = this.#thresholdAt(t, i);
        if (value === null) {
          last = null;
          continue;
        }
        const point = { x: c(i), y: v(value) };
        if (!last) d += `M${point.x.toFixed(2)},${point.y.toFixed(2)}`;
        else if (t.stepped) d += `H${((last.x + point.x) / 2).toFixed(2)}V${point.y.toFixed(2)}H${point.x.toFixed(2)}`;
        else d += `L${point.x.toFixed(2)},${point.y.toFixed(2)}`;
        last = point;
      }
      return svg`<path class="threshold ${dashed}" stroke=${color} d=${d}></path>`;
    }) : nothing;

    return html`<svg aria-hidden="true" viewBox="0 0 ${w} ${h}">${grid}${axes}${guide}${marks}${rules}</svg>`;
  }
}

if (!customElements.get('pf-chart')) customElements.define('pf-chart', PfChart);

declare global {
  interface HTMLElementTagNameMap {
    'pf-chart': PfChart;
  }
}
