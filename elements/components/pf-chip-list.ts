import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import './pf-tooltip';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { chipList } from './messages/chip-list';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...chipList };

/** Room kept for the `+N` counter before it has been drawn and measured. */
const COUNTER_ESTIMATE = 48;

/**
 * @category Utilities
 * @description A list of chips people can remove (filters applied, values picked), self-contained.
 * The chips are the page's `<option>`s (the text, or `label`), so they're in the server HTML; or
 * `chips` from script. Each chip has a remove button, and with two or more a Clear all button removes
 * them all; removing fires a cancelable `pf-remove` and, unless cancelled, the chips go. Focus moves to
 * the next chip's button, or the previous one's. With `overflow` the chips stay on one line and the
 * ones that don't fit become a `+N` counter whose tooltip lists them (for a fixed-height place, such
 * as a table cell). Other content (a link, a count) goes after the chips.
 * @slot - `<option>`s, the chips (not rendered); other content after the chips.
 * @prop chips - The chips' texts (`string[]`); set it to replace the page's.
 * @prop size - `lg` (default) or `sm`.
 * @prop overflow - One line, with a `+N` counter for the chips that don't fit.
 * @prop noClearAll - No Clear all button (`no-clear-all`).
 * @prop readonly - No remove or Clear all buttons; the chips stay readable.
 * @prop disabled - No buttons, and the chips are dimmed.
 * @prop label - Names the list.
 * @prop removeLabel - The remove buttons' verb (`remove-label`, default "Remove"); the chip's text follows.
 * @prop clearLabel - The Clear all button's text (`clear-label`, default "Clear all").
 * @event pf-remove - Chips are being removed; `detail.values` (one chip, or all of them for Clear all). Bubbles and is cancelable: cancel it to keep them (a page that holds the list itself).
 * @csspart list, chip, remove, counter, clear
 */
export class PfChipList extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'chips';
  static override properties = {
    size: { type: String, reflect: true },
    overflow: { type: Boolean, reflect: true },
    noClearAll: { type: Boolean, attribute: 'no-clear-all' },
    readonly: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    label: { type: String },
    removeLabel: { type: String, attribute: 'remove-label' },
    clearLabel: { type: String, attribute: 'clear-label' },
    _chips: { state: true },
    _visible: { state: true },
    _reserve: { state: true },
    _said: { state: true },
  };
  declare size: 'sm' | 'lg';
  declare overflow: boolean;
  declare noClearAll: boolean;
  declare readonly: boolean;
  declare disabled: boolean;
  declare label: string | undefined;
  declare removeLabel: string | undefined;
  declare clearLabel: string | undefined;
  declare _chips: string[];
  /** How many chips fit on the line; null until measured (every chip is drawn to be measured). */
  declare _visible: number | null;
  /** The room the counter takes. */
  declare _reserve: number;
  declare _said: string;

  static override styles = css`
    :host { display: block; min-width: 0; }
    .row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.25rem; min-width: 0; }
    :host([overflow]) .row { flex-wrap: nowrap; }
    :host([overflow]) ul { flex: 1 1 0; min-width: 0; }
    ul:focus { outline: none; }
    ul {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    :host([overflow]) ul { flex-wrap: nowrap; overflow: hidden; }
    li { display: flex; min-width: 0; }
    :host([overflow]) li { flex: none; }
    .chip {
      align-items: center;
      background: color-mix(in srgb, var(--text-color, currentColor) 8%, transparent);
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 15%, transparent);
      border-radius: 999px;
      box-sizing: border-box;
      color: var(--text-color, inherit);
      display: inline-flex;
      font-size: 0.875rem;
      gap: 0.25rem;
      line-height: 1.2;
      max-width: 100%;
      min-width: 0;
      padding: 0.25rem 0.625rem;
      white-space: nowrap;
    }
    :host([size='sm']) .chip { font-size: 0.75rem; padding: 0.125rem 0.5rem; }
    :host([disabled]) .chip { opacity: 0.55; }
    .text { overflow: hidden; text-overflow: ellipsis; }
    .remove, .clear {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: color-mix(in srgb, currentColor 55%, transparent);
      cursor: pointer;
      display: inline-flex;
      flex: none;
      height: 1rem;
      justify-content: center;
      margin-inline-end: -0.25rem;
      padding: 0;
      width: 1rem;
    }
    .remove:hover, .clear:hover { color: inherit; }
    .clear { border-radius: 0.375rem; height: auto; margin: 0; padding: 0.25rem 0.375rem; width: auto; font: inherit; font-size: 0.8125rem; gap: 0.25rem; }
    :is(.remove, .clear, .counter):focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 1px; }
    .counter { cursor: default; font: inherit; font-weight: 600; }
    svg { height: 0.75rem; width: 0.75rem; }
    .tip { display: flex; flex-direction: column; gap: 0.125rem; list-style: none; margin: 0; padding: 0; }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    ::slotted(option) { display: none; }
  `;

  #chips: string[] | undefined;
  #observer: MutationObserver | null = null;
  #resize: ResizeObserver | null = null;
  #widths: number[] | null = null;
  #width = 0;
  #focusAfter: number | null = null;

  constructor() {
    super();
    this.size = 'lg';
    this.overflow = false;
    this.noClearAll = false;
    this.readonly = false;
    this.disabled = false;
    this._chips = [];
    this._visible = null;
    this._reserve = COUNTER_ESTIMATE;
    this._said = '';
  }

  get chips(): string[] {
    return [...this._chips];
  }
  set chips(chips: string[] | undefined) {
    this.#chips = chips ? [...chips] : undefined;
    this.#read();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['label', 'value'] });
    void document.fonts?.ready.then(() => this.#remeasure());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#resize?.disconnect();
    this.#observer = null;
    this.#resize = null;
  }

  #read(): void {
    const next = this.#chips ?? [...this.querySelectorAll<HTMLOptionElement>(':scope > option')]
      .map((o) => (o.getAttribute('label') ?? o.textContent ?? '').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (next.length === this._chips.length && next.every((c, i) => c === this._chips[i])) return;
    this._chips = next;
    this.#remeasure();
  }

  /** Draws every chip again so they can be measured. */
  #remeasure(): void {
    this.#widths = null;
    this._visible = null;
  }

  get #list(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('ul') ?? null;
  }

  protected override updated(): void {
    if (this.#focusAfter !== null) {
      const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.remove')];
      const target = buttons[Math.min(this.#focusAfter, buttons.length - 1)];
      this.#focusAfter = null;
      if (target) target.focus();
      else this.#list?.focus();
    }
    if (!this.overflow) return;
    const list = this.#list;
    if (!list) return;
    if (!this.#resize && typeof ResizeObserver !== 'undefined') {
      // Measured on the next frame, so the change doesn't land inside this resize pass.
      this.#resize = new ResizeObserver(() => requestAnimationFrame(() => {
        if (Math.abs(list.clientWidth - this.#width) >= 1) this.#remeasure();
      }));
      this.#resize.observe(list);
    }
    this.#fit(list);
  }

  /** Works out how many chips fit: whether a counter is needed is decided before its room is taken. */
  #fit(list: HTMLElement): void {
    const total = this._chips.length;
    this.#width = list.clientWidth;
    if (!total || !list.clientWidth) return;
    if (this._visible === null) {
      this.#widths = [...list.querySelectorAll<HTMLElement>('li.item')].map((li) => li.getBoundingClientRect().width);
    }
    const widths = this.#widths;
    if (!widths || widths.length !== total) return;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const available = list.clientWidth;
    const upTo = (count: number) => widths.slice(0, count).reduce((sum, w) => sum + w, 0) + Math.max(0, count - 1) * gap;
    let fits = total;
    if (upTo(total) > available) {
      const counter = list.querySelector<HTMLElement>('li.more');
      const reserve = (counter ? counter.getBoundingClientRect().width : COUNTER_ESTIMATE) + gap;
      if (Math.abs(reserve - this._reserve) >= 1) this._reserve = reserve;
      fits = 0;
      while (fits < total && upTo(fits + 1) <= available - reserve) fits++;
      fits = Math.max(1, fits);
    }
    if (fits !== this._visible) this._visible = fits;
  }

  #remove(values: string[], index: number): void {
    const event = new CustomEvent('pf-remove', { detail: { values: [...values] }, bubbles: true, cancelable: true });
    if (!this.dispatchEvent(event)) return;
    const gone = new Set(values);
    this.#chips = this._chips.filter((chip) => !gone.has(chip));
    this.#focusAfter = values.length > 1 ? 0 : index;
    this._said = values.length > 1 ? format(this.#i18n.t.removedAll, { n: values.length }) : format(this.#i18n.t.removed, { item: values[0] });
    this.#read();
  }

  protected override render() {
    const chips = this._chips;
    const editable = !this.readonly && !this.disabled;
    const shown = this.overflow && this._visible !== null ? chips.slice(0, this._visible) : chips;
    const hidden = chips.slice(shown.length);
    const x = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="m4.5 4.5 7 7m0-7-7 7"/></svg>`;
    return html`<div class="row"><ul part="list" aria-label=${this.label || nothing} tabindex="-1">
        ${shown.map((chip, i) => html`<li class="item" style=${hidden.length && i === shown.length - 1 ? `max-width:calc(100% - ${this._reserve}px)` : nothing}>
          <span class="chip" part="chip"><span class="text">${chip}</span>${editable
            ? html`<button class="remove" part="remove" type="button" aria-label=${format(this.#i18n.t.removeItem, { label: this.removeLabel ?? this.#i18n.t.remove, item: chip })} @click=${() => this.#remove([chip], i)}>${x}</button>`
            : nothing}</span></li>`)}
        ${hidden.length
          ? html`<li class="more"><pf-tooltip><button slot="trigger" class="chip counter" part="counter" type="button"
              aria-label=${format(this.#i18n.t.moreChips, { n: hidden.length, items: hidden.join(this.#i18n.t.listSeparator) })}>+${hidden.length}</button><ul class="tip">${hidden.map((chip) => html`<li>${chip}</li>`)}</ul></pf-tooltip></li>`
          : nothing}
      </ul>
      ${editable && !this.noClearAll && chips.length > 1
        ? html`<button class="clear" part="clear" type="button" @click=${() => this.#remove(chips, 0)}>${x}${(this.clearLabel ?? this.#i18n.t.clearAll)}</button>`
        : nothing}
      <slot></slot>
      </div>
      <span class="sr" aria-live="polite">${this._said}</span>`;
  }
}

if (!customElements.get('pf-chip-list')) customElements.define('pf-chip-list', PfChipList);

declare global {
  interface HTMLElementTagNameMap {
    'pf-chip-list': PfChipList;
  }
}
