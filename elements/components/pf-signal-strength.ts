import { css, html, nothing, svg } from 'lit';
import { PfComponent } from './component';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { signalStrength } from './messages/signal-strength';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...signalStrength };

export type SignalLevel = 0 | 1 | 2 | 3 | 4;

/** The least dBm for one, two, three and four bars. */
export const SIGNAL_THRESHOLDS: readonly number[] = [-85, -75, -67, -60];
export const SIGNAL_NAMES: Record<SignalLevel, string> = { 0: 'No signal', 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Excellent' };

/** How many bars an RSSI in dBm earns: how many thresholds it meets, at most four. No value is 0. */
export function signalLevel(rssi: number | null | undefined, thresholds: readonly number[] = SIGNAL_THRESHOLDS): SignalLevel {
  if (typeof rssi !== 'number' || !Number.isFinite(rssi)) return 0;
  const met = [...thresholds].slice(0, 4).filter((t) => rssi >= t).length;
  return Math.min(4, met) as SignalLevel;
}

/** Reads a list from JSON (`[-85, -75]`) or commas (`-85, -75`). */
const toNumbers = (value: string | null): number[] => {
  if (!value) return [...SIGNAL_THRESHOLDS];
  const text = value.trim();
  try {
    const parsed: unknown = JSON.parse(text.startsWith('[') ? text : `[${text}]`);
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [...SIGNAL_THRESHOLDS];
  } catch {
    return [...SIGNAL_THRESHOLDS];
  }
};

/** Reads an RSSI from a number or text such as `-62 dBm`; empty or unreadable is no value. */
const toRssi = (value: string | null): number | undefined => {
  if (value === null) return undefined;
  const text = value.trim().replace(/\s*dbm$/i, '');
  if (text === '') return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : undefined;
};

const BARS = [4, 7, 10, 13];

/**
 * @category Feedback
 * @description Signal strength as one to four bars, self-contained: an RSSI in dBm turned into a level
 * by `thresholds`, the bars coloured by level (good, fair, poor) or in the text colour, with the
 * dBm after them if asked. It's an image named "Signal strength: Good, -62 dBm".
 * @slot - Text after the bars (a quality word, an access point's name).
 * @prop rssi - The received signal strength in dBm (`-62`, or `-62 dBm`); none is "No signal".
 * @prop thresholds - The least dBm for one, two, three and four bars (default `-85, -75, -67, -60`).
 * @prop variant - `status` (default: green, amber or red by level) or `mono` (the text colour).
 * @prop size - `sm` (12px), `md` (16px, default) or `lg` (24px).
 * @prop showValue - Shows the dBm after the bars (`show-value`).
 * @csspart bars, value
 * @cssprop --pf-signal-good - … `--pf-signal-fair`, `--pf-signal-poor`, `--pf-signal-empty`: the bar colours.
 */
export class PfSignalStrength extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'rssi';
  static override properties = {
    rssi: { converter: { fromAttribute: toRssi } },
    thresholds: { converter: { fromAttribute: toNumbers } },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    showValue: { type: Boolean, attribute: 'show-value' },
  };
  declare rssi: number | undefined;
  declare thresholds: number[];
  declare variant: 'status' | 'mono';
  declare size: 'sm' | 'md' | 'lg';
  declare showValue: boolean;

  static override styles = css`
    :host { align-items: center; display: inline-flex; font-size: 0.875rem; gap: 0.25rem; vertical-align: middle; }
    :host([size='sm']) { font-size: 0.75rem; }
    :host([size='lg']) { font-size: 1rem; }
    svg { display: block; flex: none; height: 16px; width: 16px; }
    :host([size='sm']) svg { height: 12px; width: 12px; }
    :host([size='lg']) svg { height: 24px; width: 24px; }
    rect { fill: var(--pf-signal-empty, color-mix(in srgb, currentColor 18%, transparent)); }
    .on.good { fill: var(--pf-signal-good, #16a34a); }
    .on.fair { fill: var(--pf-signal-fair, #f59e0b); }
    .on.poor { fill: var(--pf-signal-poor, #dc2626); }
    :host([variant='mono']) .on { fill: currentColor; }
    .value { font-variant-numeric: tabular-nums; white-space: nowrap; }
  `;

  constructor() {
    super();
    this.thresholds = [...SIGNAL_THRESHOLDS];
    this.variant = 'status';
    this.size = 'md';
    this.showValue = false;
  }

  /** The number of bars, 0 to 4. */
  get level(): SignalLevel {
    return signalLevel(this.rssi, this.thresholds);
  }

  protected override render() {
    const level = this.level;
    const has = typeof this.rssi === 'number' && Number.isFinite(this.rssi);
    const value = has ? `${this.rssi} dBm` : '';
    const tone = level >= 3 ? 'good' : level === 2 ? 'fair' : 'poor';
    const t = this.#i18n.t;
    const name = `${format(t.signalStrength, { level: t[`signal${level}`] })}${value ? `${t.listSeparator}${value}` : ''}`;
    return html`<svg part="bars" viewBox="0 0 16 16" role="img" aria-label=${name} data-level=${level}>
        ${BARS.map((height, i) => svg`<rect class=${i < level ? `on ${tone}` : ''} x=${0.75 + i * 4} y=${15 - height} width="2.5" height=${height} rx="0.75"></rect>`)}
      </svg>
      ${this.showValue && value ? html`<span class="value" part="value" aria-hidden="true">${value}</span>` : nothing}
      <slot></slot>`;
  }
}

if (!customElements.get('pf-signal-strength')) customElements.define('pf-signal-strength', PfSignalStrength);

declare global {
  interface HTMLElementTagNameMap {
    'pf-signal-strength': PfSignalStrength;
  }
}
