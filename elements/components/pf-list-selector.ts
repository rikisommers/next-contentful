import { css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { fold, readOptions, type SelectOption } from './options';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { listSelector } from './messages/list-selector';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...listSelector };

type Side = 'available' | 'chosen';

/**
 * @category Form Controls
 * @description A list selector, self-contained: two lists side by side, and buttons that move the
 * marked items from one to the other (a dual list box). The page writes plain `<option>`s as its
 * content, as for a native select, so the choices are in the server HTML; `selected` ones start in
 * the chosen list. The element renders its label, both lists (`role="listbox"`, several can be
 * marked), optional filter fields and the buttons in shadow DOM. The chosen list keeps the order
 * items were added, and `reorder` lets it be rearranged.
 *
 * Keyboard, in a list (as a native multiple select): Down, Up, Home and End move and mark the item
 * reached; with Shift they extend the marking; with Ctrl (⌘) they move without marking, and Space
 * marks or unmarks; Ctrl+A (⌘A) marks all; Enter moves the marked items (or the one at the cursor)
 * across; Delete removes from the chosen list; with `reorder`, Alt+Up and Alt+Down move chosen items.
 * Pointer: click marks, Ctrl or ⌘ click adds to the marking, Shift click marks a range, a double
 * click moves an item across. Form-associated: submits `name` once per chosen value.
 * @slot - `<option>` and `<optgroup>` elements (not rendered).
 * @prop label - Names the whole control.
 * @prop availableLabel, chosenLabel - The lists' headings (`available-label`, `chosen-label`; default "Available", "Chosen").
 * @prop values - The chosen values, in order. `options` - the choices (from the markup, or set from script).
 * @prop searchable - A filter field above each list.
 * @prop reorder - Buttons (and Alt+arrows) to move chosen items up and down.
 * @prop max - The most that can be chosen.
 * @prop name, disabled, required - As on a form field.
 * @event pf-change - The chosen values changed: `{ values }`. Bubbles.
 * @csspart label, pane, heading, search, listbox, option, actions, button
 */
export class PfListSelector extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;

  static override properties = {
    label: { type: String },
    availableLabel: { type: String, attribute: 'available-label' },
    chosenLabel: { type: String, attribute: 'chosen-label' },
    searchable: { type: Boolean, reflect: true },
    reorder: { type: Boolean, reflect: true },
    max: { type: Number },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    values: { attribute: false },
    _marked: { state: true },
    _cursor: { state: true },
    _filter: { state: true },
    _announcement: { state: true },
  };
  declare label: string;
  declare availableLabel: string | undefined;
  declare chosenLabel: string | undefined;
  declare searchable: boolean;
  declare reorder: boolean;
  declare max: number | undefined;
  declare name: string | undefined;
  declare disabled: boolean;
  declare required: boolean;
  declare values: string[];
  /** Marked values in each list. */
  declare _marked: Record<Side, Set<string>>;
  /** The value at the keyboard cursor in each list. */
  declare _cursor: Record<Side, string | null>;
  declare _filter: Record<Side, string>;
  declare _announcement: string;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; font-size: 0.875rem; }
    :host([disabled]) { opacity: 0.5; pointer-events: none; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .label { display: block; font-weight: 500; margin-bottom: 0.375rem; }
    .lists { align-items: stretch; display: grid; gap: 0.75rem; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
    @container (max-width: 30rem) { .lists { grid-template-columns: minmax(0, 1fr); } .actions { flex-direction: row; justify-content: center; } .actions svg { rotate: 90deg; } }
    .wrap { container-type: inline-size; }
    .pane { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
    .heading { color: var(--token-text-muted, var(--subtext-color, inherit)); display: flex; font-size: 0.8125rem; justify-content: space-between; }
    .search {
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      border-radius: var(--token-input-radius, 0.375rem);
      color: inherit;
      font: inherit;
      padding: 0.375rem 0.5rem;
    }
    [role='listbox'] {
      background: var(--pf-field-bg, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 4%, var(--token-surface-background, var(--body-background-color, transparent))));
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent);
      border-radius: 0.5rem;
      flex: 1 1 auto;
      height: var(--pf-list-selector-height, 14rem);
      overflow-y: auto;
      padding: 0.25rem;
    }
    [role='listbox']:focus-visible, .search:focus-visible, button:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
    .group { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; padding: 0.5rem 0.5rem 0.25rem; }
    .option { border-radius: 0.25rem; cursor: pointer; padding: 0.375rem 0.5rem; user-select: none; }
    .option:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent); }
    .option[aria-selected='true'] { background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 22%, transparent); }
    .option[data-cursor] { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
    [role='listbox']:not(:focus) .option[data-cursor] { outline: none; }
    .option[aria-disabled='true'] { cursor: not-allowed; opacity: 0.5; }
    .empty { color: var(--token-text-muted, var(--subtext-color, inherit)); padding: 0.5rem; }
    .actions { display: flex; flex-direction: column; gap: 0.375rem; justify-content: center; }
    .actions button, .order button {
      align-items: center;
      background: none;
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 2rem;
      justify-content: center;
      width: 2.25rem;
    }
    .actions button:not(:disabled):hover, .order button:not(:disabled):hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 8%, transparent); }
    button:disabled { cursor: not-allowed; opacity: 0.35; }
    svg { height: 1rem; width: 1rem; }
    .order { display: flex; gap: 0.375rem; justify-content: flex-end; }
  `;

  #internals: ElementInternals | undefined;
  #observer: MutationObserver | null = null;
  #fromScript = false;
  #initialised = false;
  #options: SelectOption[] = [];
  /** The last item clicked in each list, where a Shift click's range starts. */
  #anchor: Record<Side, string | null> = { available: null, chosen: null };

  constructor() {
    super();
    this.label = '';
    this.searchable = false;
    this.reorder = false;
    this.disabled = false;
    this.required = false;
    this.values = [];
    this._marked = { available: new Set(), chosen: new Set() };
    this._cursor = { available: null, chosen: null };
    this._filter = { available: '', chosen: '' };
    this._announcement = '';
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The choices. Setting them from script stops the element reading the page's `<option>`s. */
  get options(): SelectOption[] {
    return this.#options;
  }
  set options(options: SelectOption[]) {
    this.#fromScript = true;
    this.#setOptions(options);
  }

  #setOptions(options: SelectOption[]): void {
    const old = this.#options;
    this.#options = options;
    const known = new Set(options.map((o) => o.value));
    if (this.values.some((v) => !known.has(v))) this.values = this.values.filter((v) => known.has(v));
    this.requestUpdate('options', old);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'label', 'disabled', 'selected'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #read(): void {
    if (this.#fromScript) return;
    const { options, selected } = readOptions(this);
    this.#setOptions(options);
    if (!this.#initialised && options.length) {
      this.#initialised = true;
      if (!this.values.length) this.values = selected;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('values') || changed.has('name') || changed.has('required')) this.#syncForm();
  }

  #syncForm(): void {
    const internals = this.#internals;
    if (!internals) return;
    if (this.name && this.values.length) {
      const data = new FormData();
      for (const value of this.values) data.append(this.name, value);
      internals.setFormValue?.(data);
    } else {
      internals.setFormValue?.(null);
    }
    const list = this.renderRoot?.querySelector<HTMLElement>('[role="listbox"]') ?? undefined;
    if (this.required && !this.values.length) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.chooseAtLeastOneItem, list);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    this.values = readOptions(this).selected;
    this._marked = { available: new Set(), chosen: new Set() };
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  #byValue(value: string): SelectOption | undefined {
    return this.#options.find((o) => o.value === value);
  }

  /** The options shown in a list, filtered: available in markup order, chosen in the order chosen. */
  shown(side: Side): SelectOption[] {
    const chosen = new Set(this.values);
    const list = side === 'available'
      ? this.#options.filter((o) => !chosen.has(o.value))
      : this.values.map((v) => this.#byValue(v)).filter((o): o is SelectOption => !!o);
    const query = fold(this._filter[side].trim());
    return query ? list.filter((o) => fold(o.label).includes(query)) : list;
  }

  #emit(): void {
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { values: [...this.values] }, bubbles: true }));
  }

  /** Moves values across; `from` says which list they leave. */
  #move(from: Side, values: string[]): void {
    let moving = values.filter((v) => !this.#byValue(v)?.disabled);
    if (from === 'available') {
      const room = this.max ? Math.max(0, this.max - this.values.length) : Infinity;
      moving = moving.slice(0, room);
      if (!moving.length) {
        if (this.max && this.values.length >= this.max) this._announcement = format(this.#i18n.t.noMoreThan, { max: this.max });
        return;
      }
      this.values = [...this.values, ...moving];
    } else {
      if (!moving.length) return;
      const leaving = new Set(moving);
      this.values = this.values.filter((v) => !leaving.has(v));
    }
    const to: Side = from === 'available' ? 'chosen' : 'available';
    // The moved items stay marked in their new list, so they can be moved back at once.
    this._marked = { ...this._marked, [from]: new Set(), [to]: new Set(moving) };
    const shownFrom = this.shown(from);
    if (this._cursor[from] && !shownFrom.some((o) => o.value === this._cursor[from])) {
      this._cursor = { ...this._cursor, [from]: shownFrom[0]?.value ?? null };
    }
    const names = moving.length === 1 ? this.#byValue(moving[0])?.label ?? moving[0] : format(this.#i18n.t.itemsCount, { n: moving.length });
    this._announcement = format(from === 'available' ? this.#i18n.t.addedTo : this.#i18n.t.removedFrom, { items: names, list: this.chosenLabel ?? this.#i18n.t.chosen });
    this.#emit();
  }

  /** What Enter or a button moves: the marked items, else the one at the cursor. */
  #pending(side: Side): string[] {
    const shown = this.shown(side).map((o) => o.value);
    const marked = shown.filter((v) => this._marked[side].has(v));
    if (marked.length) return marked;
    const cursor = this._cursor[side];
    return cursor && shown.includes(cursor) ? [cursor] : [];
  }

  #shift(step: -1 | 1): void {
    const marked = this.values.filter((v) => this._marked.chosen.has(v));
    const moving = marked.length ? marked : this._cursor.chosen ? [this._cursor.chosen] : [];
    if (!moving.length) return;
    const values = [...this.values];
    const order = step < 0 ? moving : [...moving].reverse();
    for (const value of order) {
      const i = values.indexOf(value);
      const j = i + step;
      if (j < 0 || j >= values.length || moving.includes(values[j])) continue;
      [values[i], values[j]] = [values[j], values[i]];
    }
    if (values.join('\u0000') === this.values.join('\u0000')) return;
    this.values = values;
    this._announcement = format(step < 0 ? this.#i18n.t.movedUp : this.#i18n.t.movedDown, { items: moving.length === 1 ? (this.#byValue(moving[0])?.label ?? moving[0]) : format(this.#i18n.t.itemsCount, { n: moving.length }) });
    this.#emit();
  }

  #mark(side: Side, value: string, mode: 'only' | 'toggle' | 'range'): void {
    const option = this.#byValue(value);
    if (!option || option.disabled) return;
    let marked: Set<string>;
    if (mode === 'toggle') {
      marked = new Set(this._marked[side]);
      if (marked.has(value)) marked.delete(value);
      else marked.add(value);
    } else if (mode === 'range' && this.#anchor[side]) {
      const shown = this.shown(side).map((o) => o.value);
      const a = shown.indexOf(this.#anchor[side]!);
      const b = shown.indexOf(value);
      const [lo, hi] = a < b ? [a, b] : [b, a];
      marked = new Set(shown.slice(Math.max(0, lo), hi + 1).filter((v) => !this.#byValue(v)?.disabled));
    } else {
      marked = new Set([value]);
    }
    if (mode !== 'range') this.#anchor[side] = value;
    this._marked = { ...this._marked, [side]: marked };
    this._cursor = { ...this._cursor, [side]: value };
  }

  #onKeydown(event: KeyboardEvent, side: Side): void {
    const shown = this.shown(side);
    if (!shown.length) return;
    const values = shown.map((o) => o.value);
    const at = this._cursor[side] ? values.indexOf(this._cursor[side]!) : -1;
    const mod = event.ctrlKey || event.metaKey;
    // As in a native multiple select: moving marks the item reached; Shift extends the marking from
    // where it started; Ctrl or ⌘ moves without changing it.
    const go = (index: number) => {
      const value = values[Math.max(0, Math.min(values.length - 1, index))];
      if (event.shiftKey) this.#mark(side, value, 'range');
      else if (mod) this._cursor = { ...this._cursor, [side]: value };
      else this.#mark(side, value, 'only');
    };
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        if (event.altKey && side === 'chosen' && this.reorder) this.#shift(step);
        else go(at < 0 ? 0 : at + step);
        break;
      }
      case 'Home':
        go(0);
        break;
      case 'End':
        go(values.length - 1);
        break;
      case ' ':
        if (at >= 0) this.#mark(side, values[at], 'toggle');
        break;
      case 'a':
      case 'A':
        if (!mod) return;
        this._marked = { ...this._marked, [side]: new Set(shown.filter((o) => !o.disabled).map((o) => o.value)) };
        break;
      case 'Enter':
        this.#move(side, this.#pending(side));
        break;
      case 'Delete':
      case 'Backspace':
        if (side !== 'chosen') return;
        this.#move('chosen', this.#pending('chosen'));
        break;
      default:
        return;
    }
    event.preventDefault();
    void this.updateComplete.then(() => this.renderRoot.querySelector(`#${side} [data-cursor]`)?.scrollIntoView?.({ block: 'nearest' }));
  }

  #onClick(event: MouseEvent, side: Side, value: string): void {
    this.#mark(side, value, event.shiftKey ? 'range' : event.ctrlKey || event.metaKey ? 'toggle' : 'only');
  }

  #renderPane(side: Side): TemplateResult {
    const shown = this.shown(side);
    const heading = side === 'available' ? (this.availableLabel ?? this.#i18n.t.available) : (this.chosenLabel ?? this.#i18n.t.chosen);
    const total = side === 'available' ? this.#options.length - this.values.length : this.values.length;
    const cursor = this._cursor[side] && shown.some((o) => o.value === this._cursor[side]) ? this._cursor[side] : null;
    const optionId = (value: string) => `${side}-${this.#options.findIndex((o) => o.value === value)}`;
    let lastGroup: string | undefined;
    return html`<div class="pane" part="pane">
      <div class="heading" part="heading"><span id=${`${side}-label`}>${heading}</span><span aria-hidden="true">${total}${this.max && side === 'chosen' ? ` / ${this.max}` : ''}</span></div>
      ${this.searchable
        ? html`<input class="search" part="search" type="search" aria-label=${format(this.#i18n.t.filterList, { list: heading })} placeholder=${this.#i18n.t.filter}
            .value=${live(this._filter[side])}
            @input=${(e: Event) => { e.stopPropagation(); this._filter = { ...this._filter, [side]: (e.target as HTMLInputElement).value }; }}
            @change=${(e: Event) => e.stopPropagation()} />`
        : nothing}
      <div role="listbox" part="listbox" id=${side} tabindex="0" aria-multiselectable="true"
        aria-labelledby=${this.label ? `label ${side}-label` : `${side}-label`}
        aria-activedescendant=${cursor ? optionId(cursor) : nothing}
        @keydown=${(e: KeyboardEvent) => this.#onKeydown(e, side)}
        @focus=${() => { if (!this._cursor[side] && shown[0]) this._cursor = { ...this._cursor, [side]: shown[0].value }; }}>
        ${shown.map((option) => {
          const group = side === 'available' && option.group !== undefined && option.group !== lastGroup
            ? html`<div class="group" role="presentation">${option.group}</div>` : nothing;
          lastGroup = option.group;
          return html`${group}<div class="option" part="option" role="option" id=${optionId(option.value)}
            aria-selected=${String(this._marked[side].has(option.value))}
            aria-disabled=${option.disabled ? 'true' : nothing}
            ?data-cursor=${option.value === cursor}
            @click=${(e: MouseEvent) => this.#onClick(e, side, option.value)}
            @dblclick=${() => this.#move(side, [option.value])}>${option.label}</div>`;
        })}
        ${shown.length ? nothing : html`<div class="empty" role="presentation">${this._filter[side] ? this.#i18n.t.noMatches : this.#i18n.t.empty}</div>`}
      </div>
      ${side === 'chosen' && this.reorder ? this.#renderOrder() : nothing}
    </div>`;
  }

  #renderOrder(): TemplateResult {
    const moving = this.values.filter((v) => this._marked.chosen.has(v));
    const first = moving.length ? this.values.indexOf(moving[0]) : -1;
    const last = moving.length ? this.values.indexOf(moving[moving.length - 1]) : -1;
    return html`<div class="order" role="group" aria-label=${this.#i18n.t.order}>
      <button type="button" part="button" aria-label=${this.#i18n.t.moveUp} ?disabled=${!moving.length || first === 0} @click=${() => this.#shift(-1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M4 7l4-4 4 4"/></svg></button>
      <button type="button" part="button" aria-label=${this.#i18n.t.moveDown} ?disabled=${!moving.length || last === this.values.length - 1} @click=${() => this.#shift(1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v10M4 9l4 4 4-4"/></svg></button>
    </div>`;
  }

  protected override render() {
    const addable = this.shown('available').filter((o) => !o.disabled).map((o) => o.value);
    const removable = this.shown('chosen').filter((o) => !o.disabled).map((o) => o.value);
    const full = !!this.max && this.values.length >= this.max;
    const arrow = (d: string) => html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d=${d}/></svg>`;
    return html`<div class="wrap">
      ${this.label ? html`<span class="label" part="label" id="label">${this.label}</span>` : nothing}
      <div class="lists" role="group" aria-labelledby=${this.label ? 'label' : nothing}>
        ${this.#renderPane('available')}
        <div class="actions" part="actions" role="group" aria-label=${this.#i18n.t.moveItems}>
          <button type="button" part="button" aria-label=${this.#i18n.t.addMarked} title=${this.#i18n.t.addMarked} ?disabled=${full || !this.#pending('available').length}
            @click=${() => this.#move('available', this.#pending('available'))}>${arrow('m6 4 4 4-4 4')}</button>
          <button type="button" part="button" aria-label=${this.#i18n.t.addAll} title=${this.#i18n.t.addAll} ?disabled=${full || !addable.length}
            @click=${() => this.#move('available', addable)}>${arrow('m3 4 4 4-4 4M9 4l4 4-4 4')}</button>
          <button type="button" part="button" aria-label=${this.#i18n.t.removeMarked} title=${this.#i18n.t.removeMarked} ?disabled=${!this.#pending('chosen').length}
            @click=${() => this.#move('chosen', this.#pending('chosen'))}>${arrow('m10 4-4 4 4 4')}</button>
          <button type="button" part="button" aria-label=${this.#i18n.t.removeAll} title=${this.#i18n.t.removeAll} ?disabled=${!removable.length}
            @click=${() => this.#move('chosen', removable)}>${arrow('m13 4-4 4 4 4M7 4 3 8l4 4')}</button>
        </div>
        ${this.#renderPane('chosen')}
      </div>
      <span class="sr" role="status">${this._announcement}</span>
    </div>`;
  }
}

if (!customElements.get('pf-list-selector')) customElements.define('pf-list-selector', PfListSelector);

declare global {
  interface HTMLElementTagNameMap {
    'pf-list-selector': PfListSelector;
  }
}
