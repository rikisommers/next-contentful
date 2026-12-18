import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { nextIndex } from './keys';
import './pf-tooltip';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { navList } from './messages/nav-list';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...navList };

/** One entry in a `<pf-nav-list>`. */
export interface NavListItem {
  value: string;
  label: string;
  /** A second line under the label (beside it, when there is a `prefix`). */
  subtitle?: string;
  /** Text before the label (a code, a number). */
  prefix?: string;
  /** A short count or note after the label. */
  badge?: string;
  /** A tooltip on the badge. */
  badgeTooltip?: string;
  /** A tooltip on the whole row. */
  tooltip?: string;
  /** An info button after the row: pressing it fires `pf-info`. */
  info?: boolean;
  disabled?: boolean;
}

const infoIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M6.5 6.25a1.6 1.6 0 1 1 2.2 1.5c-.45.2-.7.55-.7 1v.5M8 11h.01"/></svg>`;

/** Reads `<option>`s in the markup: value, text, `disabled` and the extras as `data-*`. */
function readItems(host: Element): NavListItem[] {
  return [...host.querySelectorAll(':scope > option')].map((el) => {
    const option = el as HTMLOptionElement;
    const data = option.dataset;
    return {
      value: option.value,
      label: option.label || option.textContent?.trim() || option.value,
      subtitle: data.subtitle,
      prefix: data.prefix,
      badge: data.badge,
      badgeTooltip: data.badgeTooltip,
      tooltip: data.tooltip,
      info: 'info' in data,
      disabled: option.disabled,
    };
  });
}

/**
 * @category Navigation
 * @description A list of items with one current, self-contained: a master list beside its details
 * (accounts, devices, saved views). Each row is a button with an optional icon, prefix, label,
 * subtitle and badge, and the current one has `aria-current`. Arrow keys move along the list and
 * select as they go (one Tab stop; Home and End to the ends; disabled rows skipped); a click
 * selects. An info button can sit after a row, beside it rather than inside it.
 * @slot header - Above the list (its title).
 * @slot - After the list.
 * @slot icon-<value> - An icon at the start of that row.
 * @slot - The items can also be `<option>`s here (not rendered): `value`, text, `disabled`, and
 * `data-subtitle`, `data-prefix`, `data-badge`, `data-badge-tooltip`, `data-tooltip`, `data-info`.
 * @prop options - The items (`NavListItem[]`), instead of `<option>`s.
 * @prop value - The current item's value. Reflected; set it to select one (no event).
 * @prop label - The list's accessible name.
 * @prop bordered - A rule under each row.
 * @prop infoLabel - The info button's name before the row's label (`info-label`, default "More about").
 * @event pf-change - The user chose a row: `{ value, item }`. Bubbles.
 * @event pf-info - An info button was pressed: `{ value, item }`. Bubbles.
 * @csspart list, row, item, icon, prefix, label, subtitle, badge, info
 */
export class PfNavList extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    options: { attribute: false },
    value: { type: String, reflect: true },
    label: { type: String },
    bordered: { type: Boolean, reflect: true },
    infoLabel: { type: String, attribute: 'info-label' },
    _items: { state: true },
    _focus: { state: true },
  };
  declare options: NavListItem[] | undefined;
  declare value: string | undefined;
  declare label: string | undefined;
  declare bordered: boolean;
  declare infoLabel: string | undefined;
  declare _items: NavListItem[];
  /** The row holding the Tab stop. */
  declare _focus: string | undefined;

  static override styles = css`
    :host { display: block; color: var(--text-color, inherit); font-size: 0.875rem; }
    ul { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.25rem; border-radius: 0.375rem; }
    :host([bordered]) li { border-bottom: 1px solid var(--surface3, rgb(0 0 0 / 0.12)); border-radius: 0; }
    .row-tip { display: flex; flex: 1; min-width: 0; }
    ::slotted(option) { display: none; }
    .item {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 0.5rem;
      min-width: 0;
      padding: 0.5rem 0.75rem;
      border: 0;
      border-radius: inherit;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .item:hover { background: color-mix(in srgb, currentColor 7%, transparent); }
    .item:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: -2px; }
    .item[aria-current] {
      background: var(--pf-nav-list-current-bg, color-mix(in srgb, var(--accent-pri, currentColor) 16%, transparent));
      color: var(--pf-nav-list-current-fg, inherit);
    }
    .item:disabled { opacity: 0.5; cursor: not-allowed; }
    .icon { display: inline-flex; flex: none; }
    .icon:not(.filled) { display: none; }
    .text { display: flex; flex: 1; flex-direction: column; min-width: 0; }
    .line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
    .prefix { color: var(--subtext-color, inherit); flex: none; }
    .label { font-weight: 500; overflow-wrap: anywhere; }
    .subtitle { color: var(--subtext-color, inherit); font-size: 0.8125rem; }
    .badge {
      flex: none;
      padding: 0 0.375rem;
      border-radius: 9999px;
      background: var(--accent-pri, currentColor);
      color: var(--text-color-inv, Canvas);
      font-size: 0.75rem;
      line-height: 1.25rem;
    }
    .info {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 2rem;
      height: 2rem;
      padding: 0;
      border: 0;
      border-radius: 0.375rem;
      background: none;
      color: var(--subtext-color, inherit);
      cursor: pointer;
    }
    .info:hover { background: color-mix(in srgb, currentColor 7%, transparent); }
    .info:focus-visible { outline: 2px solid var(--accent-pri, currentColor); }
    .info svg { width: 1rem; height: 1rem; }
  `;

  #observer: MutationObserver | undefined;

  constructor() {
    super();
    this.bordered = false;
    this._items = [];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer ??= new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, characterData: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  /** The items: `options` when set, else the markup's `<option>`s. */
  #read(): void {
    if (!this.options) this._items = readItems(this);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('options')) this._items = this.options ?? readItems(this);
  }

  /** The item that holds the Tab stop: the focused one, else the current one, else the first enabled. */
  #stop(): NavListItem | undefined {
    const enabled = this._items.filter((i) => !i.disabled);
    return enabled.find((i) => i.value === this._focus) ?? enabled.find((i) => i.value === this.value) ?? enabled[0];
  }

  #button(value: string): HTMLButtonElement | null {
    const index = this._items.findIndex((i) => i.value === value);
    return this.renderRoot.querySelectorAll<HTMLButtonElement>('.item')[index] ?? null;
  }

  #choose(item: NavListItem): void {
    if (item.disabled) return;
    this._focus = item.value;
    if (item.value === this.value) return;
    this.value = item.value;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: item.value, item }, bubbles: true }));
  }

  #onKey = (event: KeyboardEvent, item: NavListItem): void => {
    const enabled = this._items.filter((i) => !i.disabled);
    const next = nextIndex(event.key, enabled.indexOf(item), enabled.length);
    if (next === null) return;
    event.preventDefault();
    const target = enabled[next];
    this.#choose(target);
    void this.updateComplete.then(() => this.#button(target.value)?.focus());
  };

  #onInfo = (item: NavListItem): void => {
    this.dispatchEvent(new CustomEvent('pf-info', { detail: { value: item.value, item }, bubbles: true }));
  };

  #onIconSlot = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    slot.parentElement?.classList.toggle('filled', slot.assignedNodes({ flatten: true }).length > 0);
  };

  protected override render() {
    const stop = this.#stop();
    return html`
      <slot name="header"></slot>
      <ul part="list" aria-label=${this.label ?? nothing}>
        ${this._items.map((item) => {
          const current = item.value === this.value;
          const tabbable = item === stop;
          const badge = item.badge ? html`<span class="badge" part="badge">${item.badge}</span>` : nothing;
          const button = html`<button class="item" part="item" type="button" slot="trigger"
              aria-current=${current ? 'true' : nothing} ?disabled=${item.disabled} tabindex=${tabbable ? 0 : -1}
              @click=${() => this.#choose(item)} @keydown=${(e: KeyboardEvent) => this.#onKey(e, item)}
              @focus=${() => { this._focus = item.value; }}>
              <span class="icon" part="icon"><slot name=${`icon-${item.value}`} @slotchange=${this.#onIconSlot}></slot></span>
              <span class="text">
                <span class="line">
                  ${item.prefix ? html`<span class="prefix" part="prefix">${item.prefix}</span>` : nothing}
                  <span class="label" part="label">${item.label}</span>
                  ${item.badgeTooltip ? nothing : badge}
                </span>
                ${item.subtitle ? html`<span class="subtitle" part="subtitle">${item.subtitle}</span>` : nothing}
              </span>
            </button>`;
          return html`<li part="row">
            ${item.tooltip
              ? html`<pf-tooltip class="row-tip" position="right">${button}<span>${item.tooltip}</span></pf-tooltip>`
              : button}
            ${item.badge && item.badgeTooltip
              ? html`<pf-tooltip position="right"><span class="badge" part="badge" slot="trigger" tabindex=${tabbable ? 0 : -1}
                  >${item.badge}</span><span>${item.badgeTooltip}</span></pf-tooltip>`
              : nothing}
            ${item.info
              ? html`<button class="info" part="info" type="button" tabindex=${tabbable ? 0 : -1}
                  aria-label=${format(this.#i18n.t.moreAboutItem, { label: this.infoLabel ?? this.#i18n.t.moreAbout, item: item.label })} @click=${() => this.#onInfo(item)}>${infoIcon}</button>`
              : nothing}
          </li>`;
        })}
      </ul>
      <slot></slot>
    `;
  }
}

if (!customElements.get('pf-nav-list')) customElements.define('pf-nav-list', PfNavList);

declare global {
  interface HTMLElementTagNameMap {
    'pf-nav-list': PfNavList;
  }
}
