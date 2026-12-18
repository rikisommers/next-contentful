import { css, html, nothing, svg } from 'lit';
import { PfComponent } from './component';
import { arcPath } from './chart-math';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { gauge } from './messages/gauge';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...gauge };

export type GaugeStatus = 'good' | 'warning' | 'bad' | 'unreachable';
export type GaugeHeight = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto';

const STATUS: Record<GaugeStatus, string> = { good: '#16a34a', warning: '#f59e0b', bad: '#dc2626', unreachable: '#9ca3af' };
/** Zone colours, low to high: good, warning, bad, then deeper reds. */
const ZONES = ['#16a34a', '#f59e0b', '#dc2626', '#991b1b', '#7f1d1d'];

const W = 200;
const H = 104;
const HALF = Math.PI / 2;

/** Reads thresholds from JSON (`[60, 85]`) or a comma list (`60, 85`). */
const toStops = (value: string | null): number[] => {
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
 * @description A semicircle gauge for one value against a scale, self-contained and drawn in SVG:
 * a value arc over a faint track, an optional thin outer ring of threshold zones, and the value and
 * a label in the middle. Use it for one percentage or ratio against a target, limit or capacity.
 * It's a `role="meter"`, named by its label, with the value (and status) as its text.
 * @prop value - The value, clamped to `min`…`max`.
 * @prop min, max - The scale (default 0 to 100).
 * @prop thresholds - Zone boundaries within the scale (`[60, 85]` or `60, 85`): a thin outer ring,
 *   coloured low to high from `--pf-gauge-zone-1`… (green, amber, red by default).
 * @prop status - `good`, `warning`, `bad` or `unreachable`: the value arc's colour, and said with the
 *   value. Without it the arc is `--pf-gauge-color` (default the theme's accent).
 * @prop centerValue - The middle text (`center-value`; default the value). `unit` follows it, smaller.
 * @prop centerText - A line under it (`center-text`); also the gauge's name unless `label` is set.
 * @prop label - The gauge's name, and the tooltip's (default `center-text`).
 * @prop cutout - The hole, as a percentage of the radius (default 70).
 * @prop height - `xs` 80px, `sm` 120px, `md` 160px (default), `lg` 220px, `xl` 300px, or `auto`.
 * @csspart gauge, value, track, zones, center, tooltip
 * @cssprop --pf-gauge-color - The value arc without a status.
 * @cssprop --pf-gauge-zone-1 - … `--pf-gauge-zone-5`: the threshold zones.
 */
export class PfGauge extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    thresholds: { converter: { fromAttribute: toStops } },
    status: { type: String, reflect: true },
    centerValue: { type: String, attribute: 'center-value' },
    centerText: { type: String, attribute: 'center-text' },
    unit: { type: String },
    label: { type: String },
    cutout: { type: Number },
    height: { type: String, reflect: true },
  };
  declare value: number;
  declare min: number;
  declare max: number;
  declare thresholds: number[];
  declare status: GaugeStatus | undefined;
  declare centerValue: string | undefined;
  declare centerText: string | undefined;
  declare unit: string | undefined;
  declare label: string | undefined;
  declare cutout: number;
  declare height: GaugeHeight;

  static override styles = css`
    :host { color: var(--text-color, inherit); display: block; height: 160px; position: relative; }
    :host([height='xs']) { height: 80px; }
    :host([height='sm']) { height: 120px; }
    :host([height='lg']) { height: 220px; }
    :host([height='xl']) { height: 300px; }
    :host([height='auto']) { height: 100%; }
    .wrap { height: 100%; position: relative; }
    svg { display: block; height: 100%; margin-inline: auto; max-width: 100%; overflow: visible; }
    .value-text { fill: var(--text-color, currentColor); font-size: 26px; font-weight: 600; }
    .unit { font-size: 17px; font-weight: 500; }
    .center-text { fill: var(--subtext-color, currentColor); font-size: 11px; }
    .tip {
      background: var(--surface1, Canvas);
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 15%, transparent);
      border-radius: 0.375rem;
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.15);
      font-size: 0.75rem;
      left: 50%;
      opacity: 0;
      padding: 0.25rem 0.5rem;
      pointer-events: none;
      position: absolute;
      top: 0;
      transition: opacity var(--duration-fast, 0.2s);
      translate: -50% -100%;
      white-space: nowrap;
    }
    .tip strong { display: block; }
    .wrap:hover .tip { opacity: 1; }
    .arc { transition: d var(--duration-normal, 0.5s) var(--ease-out-cubic, ease-out); }
    @media (prefers-reduced-motion: reduce) { .arc, .tip { transition: none; } }
  `;

  constructor() {
    super();
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.thresholds = [];
    this.cutout = 70;
    this.height = 'md';
  }

  /** The value, clamped, as a share of the scale (0 to 1). */
  get fraction(): number {
    const span = this.max - this.min;
    if (!(span > 0) || !Number.isFinite(this.value)) return 0;
    return Math.min(1, Math.max(0, (this.value - this.min) / span));
  }

  #format(value: number): string {
    try {
      return new Intl.NumberFormat(this.#i18n.lang, { maximumFractionDigits: 2 }).format(value);
    } catch {
      return String(value);
    }
  }

  #color(): string {
    return this.status && STATUS[this.status]
      ? `var(--pf-chart-status-${this.status}, ${STATUS[this.status]})`
      : 'var(--pf-gauge-color, var(--pf-chart-1, var(--accent-pri, #2563eb)))';
  }

  protected override render() {
    const stops = (this.thresholds ?? []).filter((t) => t > this.min && t < this.max).sort((a, b) => a - b);
    const zoned = stops.length > 0;
    const cx = W / 2;
    const cy = H - 2;
    const outer = Math.min(W / 2, H) - 2;
    const thickness = outer * (1 - Math.min(95, Math.max(5, this.cutout ?? 70)) / 100);
    // Value ring 4 parts, a gap of 0.5, the zone ring 0.5 (when there are thresholds).
    const unit = thickness / (zoned ? 5 : 4);
    const valueOuter = zoned ? outer - unit : outer;
    const valueInner = valueOuter - unit * 4;
    const color = this.#color();
    const at = (v: number) => -HALF + Math.PI * ((v - this.min) / (this.max - this.min));
    const end = -HALF + Math.PI * this.fraction;
    const shown = this.centerValue ?? this.#format(Number.isFinite(this.value) ? this.value : 0);
    const name = this.label ?? this.centerText ?? '';
    const t = this.#i18n.t;
    const statusName = this.status ? { good: t.statusGood, warning: t.statusWarning, bad: t.statusBad, unreachable: t.statusUnreachable }[this.status] : '';
    const text = `${shown}${this.unit ? ` ${this.unit}` : ''}${statusName ? `, ${statusName}` : ''}`;
    const bounds = [this.min, ...stops, this.max];
    return html`<div class="wrap" part="gauge" role="meter" aria-label=${name || nothing}
      aria-valuenow=${Math.min(this.max, Math.max(this.min, this.value))} aria-valuemin=${this.min} aria-valuemax=${this.max} aria-valuetext=${text}>
      <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <path part="track" d=${arcPath(cx, cy, valueOuter, valueInner, -HALF, HALF)} style="fill: color-mix(in srgb, ${color} 15%, transparent)"></path>
        ${this.fraction > 0
          ? svg`<path class="arc" part="value" d=${arcPath(cx, cy, valueOuter, valueInner, -HALF, end)} style="fill: ${color}"></path>`
          : nothing}
        ${zoned
          ? svg`<g part="zones" opacity="0.6">${bounds.slice(0, -1).map((from, i) =>
              svg`<path d=${arcPath(cx, cy, outer, outer - unit * 0.5, at(from) + (i ? 0.01 : 0), at(bounds[i + 1]) - (i < bounds.length - 2 ? 0.01 : 0))}
                style="fill: var(--pf-gauge-zone-${i + 1}, ${ZONES[Math.min(i, ZONES.length - 1)]})"></path>`)}</g>`
          : nothing}
        <g part="center">
          <text class="value-text" x=${cx} y=${this.centerText ? cy - 22 : cy - 6} text-anchor="middle">${shown}${this.unit ? svg`<tspan class="unit" dx="2">${this.unit}</tspan>` : nothing}</text>
          ${this.centerText ? svg`<text class="center-text" x=${cx} y=${cy - 4} text-anchor="middle">${this.centerText}</text>` : nothing}
        </g>
      </svg>
      ${name || statusName
        ? html`<div class="tip" part="tooltip" aria-hidden="true">${statusName ? html`<strong>${statusName}</strong>` : nothing}${name ? `${name}: ` : ''}${shown}${this.unit ?? ''}</div>`
        : nothing}
    </div>`;
  }
}

if (!customElements.get('pf-gauge')) customElements.define('pf-gauge', PfGauge);

declare global {
  interface HTMLElementTagNameMap {
    'pf-gauge': PfGauge;
  }
}
