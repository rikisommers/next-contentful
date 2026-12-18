import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import './pf-badge';

export type PfBadgeCountType = 'default' | 'info' | 'success' | 'warning' | 'error' | 'disabled';

export interface PfBadgeCountSegment {
  count: number;
  /** What is counted ("healthy"): read after the number, "12 healthy". */
  label?: string;
  type?: PfBadgeCountType;
}

/**
 * @category Data Tables
 * @description How a population splits across states, as a row of counted badges: devices by health,
 * tickets by priority. Segments keep the order given, so a state sits in the same place in every row,
 * and zero counts are left out unless `show-zero`. Write each segment as a `<data>` in the tag, so
 * the counts are in the server HTML (`<data value="12" data-type="success">12 healthy</data>`: it reads
 * whole before the script loads; the label is what follows the number), or set `segments` from script. Each badge is named "12 healthy".
 * @prop segments - `{ count, label?, type? }[]`; replaces the `<data>` children.
 * @prop label - Names the group ("Devices by health").
 * @prop showZero - Keep segments whose count is 0 (`show-zero`).
 * @prop impact - The badges' `low` (default) or `high`.
 * @csspart group, badge
 */
export class PfBadgeCount extends PfComponent {
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'segments';

  /** What it shows, as text: a `pf-table` cell's value when the cell has no text of its own. */
  get textValue(): string {
    return this.visibleSegments.map((s) => (s.label ? `${s.count} ${s.label}` : String(s.count))).join(', ');
  }

  static override properties = {
    segments: { attribute: false },
    label: { type: String },
    showZero: { type: Boolean, attribute: 'show-zero' },
    impact: { type: String },
    _read: { state: true },
  };
  declare segments: PfBadgeCountSegment[] | undefined;
  declare label: string | undefined;
  declare showZero: boolean;
  declare impact: 'low' | 'high';
  declare _read: PfBadgeCountSegment[];

  static override styles = css`
    :host { display: inline-flex; max-width: 100%; min-width: 0; vertical-align: middle; }
    :host([hidden]) { display: none; }
    .group { align-items: center; display: flex; flex-wrap: nowrap; gap: 0.25rem; min-width: 0; overflow: hidden; }
    slot { display: none; }
  `;

  #observer: MutationObserver | undefined;

  constructor() {
    super();
    this.showZero = false;
    this.impact = 'low';
    this._read = [];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#readData();
    this.#observer = new MutationObserver(() => this.#readData());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'data-type'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #readData(): void {
    this._read = [...this.querySelectorAll(':scope > data')].map((data) => {
      const count = Number((data as HTMLDataElement).value) || 0;
      // The text reads "12 healthy" before the script loads; the label is what follows the number.
      const label = (data.textContent ?? '').trim().replace(/^[\d.,\s]+/, '').trim();
      const type = ((data as HTMLElement).dataset.type as PfBadgeCountType | undefined) ?? 'default';
      return { count, label: label || undefined, type };
    });
  }

  /** The segments shown, in order. */
  get visibleSegments(): PfBadgeCountSegment[] {
    return (this.segments ?? this._read).filter((s) => this.showZero || s.count !== 0);
  }

  protected override render() {
    const label = this.label;
    return html`<div class="group" part="group" role=${label ? 'group' : nothing} aria-label=${label ?? nothing}>
      ${this.visibleSegments.map((s) => html`<pf-badge part="badge" label=${String(s.count)} type=${s.type ?? 'default'} impact=${this.impact}
        role=${s.label ? 'img' : nothing} aria-label=${s.label ? `${s.count} ${s.label}` : nothing}></pf-badge>`)}
    </div><slot></slot>`;
  }
}

if (!customElements.get('pf-badge-count')) customElements.define('pf-badge-count', PfBadgeCount);

declare global {
  interface HTMLElementTagNameMap {
    'pf-badge-count': PfBadgeCount;
  }
}
