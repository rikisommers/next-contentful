import { css, html, nothing, svg } from 'lit';
import { PfComponent } from './component';
import { linePath } from './chart-math';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { trend } from './messages/trend';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...trend };

export type TrendDirection = 'up-is-bad' | 'up-is-good';
export type TrendStatus = 'good' | 'warning' | 'bad' | 'unreachable';

const STATUS: Record<TrendStatus, string> = { good: '#16a34a', warning: '#f59e0b', bad: '#dc2626', unreachable: '#9ca3af' };

/** Reads the series from JSON (`[3, 5, 4]`) or a comma list (`3, 5, 4`). */
const toSeries = (value: string | null): number[] => {
  if (!value) return [];
  const text = value.trim();
  try {
    const parsed: unknown = JSON.parse(text.startsWith('[') ? text : `[${text}]`);
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
  } catch {
    return [];
  }
};

/**
 * @category Data Visualization
 * @description One metric as a tile, self-contained: the current value large, the change over the
 * period (an arrow and a signed amount, green when it's an improvement and red when it's a
 * regression), and a sparkline of the recent values. The value, change and series are in shadow DOM;
 * screen readers get the label, value and change as one sentence, the sparkline being decoration.
 * @prop value - The current value as shown (`"98.2"`, `"1.4k"`).
 * @prop unit - After the value, smaller, and after the change (`%`, `ms`).
 * @prop data - The recent values (`number[]`; JSON or a comma list in the attribute).
 * @prop delta - The change over the period; default the last value minus the first. 0 hides it.
 * @prop deltaDirection - `up-is-bad` (default: a rise is a regression, as with latency) or `up-is-good`
 *   (`delta-direction`).
 * @prop label - What the metric is; shown above the value and names the tile.
 * @prop mode - The sparkline: `line` (default) or `area`.
 * @prop status - `good`, `warning`, `bad` or `unreachable`: the sparkline's colour.
 * @prop height - `xs` 80px, `sm` 120px, `md` 160px, `lg` 220px, `xl` 300px or `auto` (default: fits its content).
 * @csspart tile, label, value, unit, delta, sparkline
 * @cssprop --pf-trend-color - The sparkline without a status (default the theme's accent).
 * @cssprop --pf-trend-good, --pf-trend-bad - The change's colours (green, red).
 */
export class PfTrend extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    value: { type: String },
    unit: { type: String },
    data: { converter: { fromAttribute: toSeries } },
    delta: { type: Number },
    deltaDirection: { type: String, attribute: 'delta-direction' },
    label: { type: String },
    mode: { type: String, reflect: true },
    status: { type: String, reflect: true },
    height: { type: String, reflect: true },
  };
  declare value: string;
  declare unit: string | undefined;
  declare data: number[];
  declare delta: number | undefined;
  declare deltaDirection: TrendDirection;
  declare label: string | undefined;
  declare mode: 'line' | 'area';
  declare status: TrendStatus | undefined;
  declare height: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto' | undefined;

  static override styles = css`
    :host { color: var(--text-color, inherit); display: block; }
    :host([height='xs']) { height: 80px; }
    :host([height='sm']) { height: 120px; }
    :host([height='md']) { height: 160px; }
    :host([height='lg']) { height: 220px; }
    :host([height='xl']) { height: 300px; }
    :host([height='auto']) { height: 100%; }
    .tile { display: flex; flex-direction: column; gap: 0.25rem; height: 100%; }
    .label { color: var(--subtext-color, inherit); font-size: 0.8125rem; }
    .head { align-items: baseline; display: flex; gap: 0.5rem; justify-content: space-between; }
    .value { font-size: 1.75rem; font-variant-numeric: tabular-nums; font-weight: 600; line-height: 1.1; }
    .unit { font-size: 0.65em; font-weight: 500; margin-left: 0.125rem; }
    .delta { align-items: center; display: inline-flex; font-size: 0.8125rem; font-variant-numeric: tabular-nums; font-weight: 600; gap: 0.125rem; }
    .delta.good { color: var(--pf-trend-good, #15803d); }
    .delta.bad { color: var(--pf-trend-bad, #b91c1c); }
    .delta svg { height: 0.875rem; width: 0.875rem; }
    .spark { flex: 1 1 auto; min-height: 2rem; }
    svg.line-chart { display: block; height: 100%; overflow: visible; width: 100%; }
    .line { fill: none; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .area { opacity: 0.18; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
  `;

  constructor() {
    super();
    this.value = '';
    this.data = [];
    this.deltaDirection = 'up-is-bad';
    this.mode = 'line';
  }

  /** The change: `delta`, or the last value minus the first. */
  get change(): number {
    const series = this.data ?? [];
    const derived = series.length >= 2 ? series[series.length - 1] - series[0] : 0;
    const change = this.delta ?? derived;
    return Number.isFinite(change) ? change : 0;
  }

  /** Whether the change is a regression for this metric. */
  get regression(): boolean {
    const change = this.change;
    return change !== 0 && change > 0 === (this.deltaDirection !== 'up-is-good');
  }

  #signed(change: number): string {
    const lang = this.#i18n.lang;
    let text: string;
    try {
      text = new Intl.NumberFormat(lang, { maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(change);
    } catch {
      text = `${change > 0 ? '+' : ''}${change}`;
    }
    return `${text}${this.unit ?? ''}`;
  }

  #sparkline() {
    const series = (this.data ?? []).filter(Number.isFinite);
    if (series.length < 2) return nothing;
    const w = 100;
    const h = 30;
    const lo = Math.min(...series);
    const hi = Math.max(...series);
    const span = hi - lo || 1;
    const points = series.map((v, i) => ({ x: (i / (series.length - 1)) * w, y: h - 1 - ((v - lo) / span) * (h - 2) }));
    const line = linePath(points);
    const color = this.status && STATUS[this.status]
      ? `var(--pf-chart-status-${this.status}, ${STATUS[this.status]})`
      : 'var(--pf-trend-color, var(--pf-chart-1, var(--accent-pri, #2563eb)))';
    return html`<div class="spark" part="sparkline"><svg class="line-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      ${this.mode === 'area' ? svg`<path class="area" fill=${color} d=${`${line} L${w} ${h} L0 ${h} Z`}></path>` : nothing}
      <path class="line" stroke=${color} d=${line}></path>
    </svg></div>`;
  }

  protected override render() {
    const change = this.change;
    const tone = change === 0 ? '' : this.regression ? 'bad' : 'good';
    const t = this.#i18n.t;
    const words = change === 0 ? '' : `${format(change > 0 ? t.trendUp : t.trendDown, { change: this.#signed(Math.abs(change)).replace(/^\+/, '') })}${t.listSeparator}${this.regression ? t.worse : t.better}`;
    return html`<div class="tile" part="tile" role="group" aria-label=${this.label || nothing}>
      ${this.label ? html`<span class="label" part="label" aria-hidden="true">${this.label}</span>` : nothing}
      <div class="head" aria-hidden="true">
        <span class="value" part="value">${this.value}${this.unit ? html`<span class="unit" part="unit">${this.unit}</span>` : nothing}</span>
        ${change !== 0
          ? html`<span class="delta ${tone}" part="delta">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${change > 0
                ? svg`<path d="M2 11l4-4 3 3 5-5M10 5h4v4"/>`
                : svg`<path d="M2 5l4 4 3-3 5 5M10 11h4V7"/>`}</svg>${this.#signed(change)}</span>`
          : nothing}
      </div>
      <span class="sr">${this.label ? `${this.label}: ` : ''}${this.value}${this.unit ? ` ${this.unit}` : ''}${words ? `, ${words}` : ''}</span>
      ${this.#sparkline()}
    </div>`;
  }
}

if (!customElements.get('pf-trend')) customElements.define('pf-trend', PfTrend);

declare global {
  interface HTMLElementTagNameMap {
    'pf-trend': PfTrend;
  }
}
