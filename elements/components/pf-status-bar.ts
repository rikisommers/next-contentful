import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

/** One part of a `pf-status-bar`. */
export interface StatusBarSegment {
  /** Its share of the bar, in percent. */
  percentage: number;
  label?: string;
  /** Its colour; default from `--pf-chart-1`… */
  color?: string;
  /** Shown instead of the percentage (a count: "12 devices"). */
  value?: string;
}

const PALETTE = ['var(--accent-pri, #2563eb)', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
const colorAt = (i: number) => `var(--pf-chart-${(i % 8) + 1}, ${PALETTE[i % 8]})`;

/** Dark or light text for a background: read from a hex or rgb() colour, else light. */
export function inkFor(background: string): string {
  let rgb: number[] | null = null;
  const hex = background.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    rgb = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  } else {
    const m = background.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
    if (m) rgb = [m[1], m[2], m[3]].map(Number);
  }
  if (!rgb) return '#fff';
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#111' : '#fff';
}

/**
 * @category Data Visualization
 * @description A bar split into coloured segments by share, self-contained: devices by state, storage by
 * type. The segments are the page's `<data>` elements (`value` the percentage, the text the label,
 * `data-color`, `data-value` for the text shown instead of the percentage), so they're in the server
 * HTML, or `segments` from script. Hovering a segment shows its label and share; with
 * `tooltip-mode="summary"` hovering anywhere lists them all. Keyboard focus shows the summary. Screen
 * readers get each segment as an image ("Online: 62%").
 * @slot - `<data>` elements: the segments. Not rendered.
 * @prop segments - The segments (`StatusBarSegment[]`); set it to replace the page's.
 * @prop size - `sm` (8px, default), `md` (12px) or `lg` (16px).
 * @prop tooltipMode - `segment` (default: each its own) or `summary` (one listing all) (`tooltip-mode`).
 * @prop noTooltip - No tooltips (`no-tooltip`).
 * @prop showValues - Each segment's label and share inside it; the bar grows to fit (`show-values`).
 * @prop segmentGap - Space between segments in px (`segment-gap`, default 0).
 * @prop label - Names the bar.
 * @csspart bar, segment, tooltip
 */
export class PfStatusBar extends PfComponent {
  static override properties = {
    size: { type: String, reflect: true },
    tooltipMode: { type: String, attribute: 'tooltip-mode' },
    noTooltip: { type: Boolean, attribute: 'no-tooltip' },
    showValues: { type: Boolean, attribute: 'show-values', reflect: true },
    segmentGap: { type: Number, attribute: 'segment-gap' },
    label: { type: String },
    _read: { state: true },
    _hover: { state: true },
    _focused: { state: true },
  };
  declare size: 'sm' | 'md' | 'lg';
  declare tooltipMode: 'segment' | 'summary';
  declare noTooltip: boolean;
  declare showValues: boolean;
  declare segmentGap: number;
  declare label: string | undefined;
  declare _read: StatusBarSegment[];
  /** The segment under the pointer; -1 for none. */
  declare _hover: number;
  declare _focused: boolean;

  static override styles = css`
    :host { display: block; font-size: 0.75rem; position: relative; }
    .bar {
      border-radius: 999px;
      display: flex;
      height: 8px;
      overflow: hidden;
      outline: none;
    }
    :host([size='md']) .bar { height: 12px; }
    :host([size='lg']) .bar { height: 16px; }
    :host([show-values]) .bar { height: auto; min-height: 16px; }
    .bar:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 2px; }
    .segment { align-items: center; display: flex; min-width: 0; overflow: hidden; }
    .inside {
      font-weight: 600;
      overflow: hidden;
      padding: 0.125rem 0.375rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tip {
      background: var(--surface1, Canvas);
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 15%, transparent);
      border-radius: 0.375rem;
      bottom: 100%;
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.15);
      color: var(--text-color, inherit);
      margin-bottom: 0.375rem;
      padding: 0.25rem 0.5rem;
      pointer-events: none;
      position: absolute;
      translate: -50% 0;
      white-space: nowrap;
      z-index: 2;
    }
    .tip div { align-items: center; display: flex; gap: 0.375rem; }
    .tip .share { font-variant-numeric: tabular-nums; font-weight: 600; margin-left: auto; padding-left: 0.75rem; }
    .swatch { border-radius: 2px; display: inline-block; flex: none; height: 0.625rem; width: 0.625rem; }
    ::slotted(data) { display: none; }
  `;

  #observer: MutationObserver | null = null;
  #segments: StatusBarSegment[] | undefined;

  constructor() {
    super();
    this.size = 'sm';
    this.tooltipMode = 'segment';
    this.noTooltip = false;
    this.showValues = false;
    this.segmentGap = 0;
    this._read = [];
    this._hover = -1;
    this._focused = false;
  }

  get segments(): StatusBarSegment[] {
    return this.#segments ?? this._read;
  }
  set segments(segments: StatusBarSegment[] | undefined) {
    this.#segments = segments;
    this.requestUpdate();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#readData();
    this.#observer = new MutationObserver(() => this.#readData());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  #readData(): void {
    this._read = [...this.querySelectorAll<HTMLDataElement>(':scope > data')].map((d) => {
      const segment: StatusBarSegment = { percentage: Number.parseFloat(d.value) || 0 };
      const label = d.textContent?.replace(/\s+/g, ' ').trim();
      if (label) segment.label = label;
      if (d.dataset.color) segment.color = d.dataset.color;
      if (d.dataset.value) segment.value = d.dataset.value;
      return segment;
    });
  }

  #share(segment: StatusBarSegment): string {
    return segment.value ?? `${Math.round(segment.percentage * 10) / 10}%`;
  }

  #describe(segment: StatusBarSegment): string {
    return segment.label ? `${segment.label}: ${this.#share(segment)}` : this.#share(segment);
  }

  /** Where a segment's middle is, as a share of the bar, for its tooltip. */
  #middle(index: number): number {
    const shown = this.segments.filter((s) => s.percentage > 0);
    const total = shown.reduce((sum, s) => sum + s.percentage, 0) || 1;
    let before = 0;
    for (let i = 0; i < index; i++) if (this.segments[i].percentage > 0) before += this.segments[i].percentage;
    return ((before + this.segments[index].percentage / 2) / total) * 100;
  }

  #tooltip() {
    if (this.noTooltip) return nothing;
    const summary = this.tooltipMode === 'summary' || (this._focused && this._hover < 0);
    if (summary && (this._hover >= 0 || this._focused)) {
      return html`<div class="tip" part="tooltip" aria-hidden="true" style="left:50%">
        ${this.segments.map((s, i) => html`<div><span class="swatch" style="background:${s.color ?? colorAt(i)}"></span>${s.label ?? ''}<span class="share">${this.#share(s)}</span></div>`)}
      </div>`;
    }
    if (this._hover < 0) return nothing;
    const segment = this.segments[this._hover];
    if (!segment) return nothing;
    return html`<div class="tip" part="tooltip" aria-hidden="true" style="left:${this.#middle(this._hover)}%">${this.#describe(segment)}</div>`;
  }

  protected override render() {
    const segments = this.segments;
    const gap = Math.max(0, this.segmentGap || 0);
    return html`
      ${this.#tooltip()}
      <div class="bar" part="bar" role="group" aria-label=${this.label || nothing} style="gap:${gap}px"
        tabindex=${this.noTooltip ? nothing : '0'}
        @focus=${() => { this._focused = true; }} @blur=${() => { this._focused = false; }}
        @pointerleave=${() => { this._hover = -1; }}>
        ${segments.map((s, i) => (s.percentage > 0
          ? html`<div class="segment" part="segment" role="img" aria-label=${this.#describe(s)}
              style="flex:${s.percentage} 1 0; background:${s.color ?? colorAt(i)}; color:${inkFor(s.color ?? '')}"
              @pointerenter=${() => { this._hover = i; }}>
              ${this.showValues ? html`<span class="inside" aria-hidden="true">${this.#describe(s)}</span>` : nothing}
            </div>`
          : nothing))}
      </div>
      <slot></slot>
    `;
  }
}

if (!customElements.get('pf-status-bar')) customElements.define('pf-status-bar', PfStatusBar);

declare global {
  interface HTMLElementTagNameMap {
    'pf-status-bar': PfStatusBar;
  }
}
