import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel } from './place';

/** One choice, as read from the page's `<option>`s or set through `options`. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** The `<optgroup>` label it sits under, if any. */
  group?: string;
}

const GAP = 4;

/** Case- and accent-insensitive text for matching what's typed. */
const fold = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** The options written in the page: `<option>`s, directly or in `<optgroup>`s. */
export function readOptions(host: Element): { options: SelectOption[]; selected: string[] } {
  const options: SelectOption[] = [];
  const selected: string[] = [];
  const add = (el: HTMLOptionElement, group?: string, groupDisabled = false) => {
    const label = (el.getAttribute('label') ?? el.textContent ?? '').trim();
    const value = el.getAttribute('value') ?? label;
    options.push({ value, label, disabled: groupDisabled || el.hasAttribute('disabled'), group });
    if (el.hasAttribute('selected')) selected.push(value);
  };
  for (const child of host.children) {
    if (child.localName === 'option') add(child as HTMLOptionElement);
    else if (child.localName === 'optgroup') {
      const group = child.getAttribute('label') ?? '';
      for (const option of child.querySelectorAll(':scope > option')) add(option as HTMLOptionElement, group, child.hasAttribute('disabled'));
    }
  }
  return { options, selected };
}

/**
 * @category Forms
 * @description A select you can type into to narrow the choices, one value or several: an editable
 * combobox (ARIA's list-autocomplete pattern), self-contained. The page writes plain `<option>`s
 * (and `<optgroup>`s) as its content, as for a native select, so the choices are in the server HTML;
 * the element reads them and renders its own label, input, listbox and, for `multiple`, the chosen
 * values as removable chips, in shadow DOM. The listbox is a popover beside the field (CSS anchor
 * positioning, placed by the element where that's missing).
 *
 * Keyboard: typing filters and opens the list; Down and Up (or Alt+Down) open it and move; Home and
 * End jump while it's open; Enter chooses; Esc closes, then clears what was typed; Backspace in an
 * empty field removes the last chosen value (`multiple`). With `multiple` the list stays open
 * while you pick. Form-associated: submits `name` once per value; `required` is checked.
 * @slot - `<option>` and `<optgroup>` elements (not rendered: the element draws its own list).
 * @prop label - Its name, shown above the field unless `hide-label`.
 * @prop hideLabel - Keeps the label for screen readers only (`hide-label`).
 * @prop placeholder - Hint text when nothing is chosen.
 * @prop multiple - Several values: chips in the field, the list stays open.
 * @prop value - The chosen value (the first, with `multiple`). Setting it chooses that value.
 * @prop values - Every chosen value, in the order chosen.
 * @prop options - The choices. Read from the `<option>`s; set it to replace them from script.
 * @prop name, disabled, required - As on a form field.
 * @prop emptyLabel - Shown when nothing matches (`empty-label`, default "No matches").
 * @prop removeLabel - The chip buttons' verb (`remove-label`, default "Remove").
 * @event pf-change - The choice changed; `detail` is `{ value, values }`. Bubbles.
 * @csspart label, field, input, listbox, option, chip
 */
export class PfSelect extends PfComponent {
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    placeholder: { type: String },
    multiple: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    emptyLabel: { type: String, attribute: 'empty-label' },
    removeLabel: { type: String, attribute: 'remove-label' },
    values: { attribute: false },
    _open: { state: true },
    _query: { state: true },
    _active: { state: true },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare placeholder: string | undefined;
  declare multiple: boolean;
  declare name: string | undefined;
  declare disabled: boolean;
  declare required: boolean;
  declare emptyLabel: string;
  declare removeLabel: string;
  declare values: string[];
  declare _open: boolean;
  /** What's typed; null while the single-select field shows its chosen label. */
  declare _query: string | null;
  /** Index into the visible options of the one keyboard focus is on. */
  declare _active: number;

  static override styles = css`
    :host { display: block; color: var(--text-color, inherit); font-size: 0.875rem; }
    :host([disabled]) { opacity: 0.5; pointer-events: none; }
    .label { display: block; font-weight: 500; margin-bottom: 0.25rem; }
    :host([hide-label]) .label, .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .field {
      anchor-name: --pf-select-field;
      align-items: center;
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, var(--body-background-color, transparent)));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0.375rem;
      cursor: text;
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      min-height: 2.125rem;
      padding: 0.1875rem 2rem 0.1875rem 0.5rem;
      position: relative;
    }
    .field:focus-within { border-color: var(--accent-pri, currentColor); outline: 1px solid var(--accent-pri, currentColor); }
    input {
      background: none;
      border: 0;
      color: inherit;
      flex: 1 1 4rem;
      font: inherit;
      min-width: 4rem;
      outline: none;
      padding: 0.25rem 0;
    }
    input::placeholder { color: color-mix(in srgb, currentColor 60%, transparent); }
    .chevron {
      height: 1rem;
      opacity: 0.7;
      pointer-events: none;
      position: absolute;
      right: 0.625rem;
      top: 50%;
      translate: 0 -50%;
      transition: rotate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out);
      width: 1rem;
    }
    :host([open]) .chevron { rotate: 180deg; }
    .chip {
      align-items: center;
      background: var(--pf-chip-bg, var(--surface2, color-mix(in srgb, currentColor 8%, transparent)));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 15%, transparent);
      border-radius: 9999px;
      display: inline-flex;
      font-size: 0.8125rem;
      gap: 0.125rem;
      line-height: 1.25rem;
      padding: 0 0.125rem 0 0.5rem;
      white-space: nowrap;
    }
    .chip button {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 1.125rem;
      justify-content: center;
      padding: 0;
      width: 1.125rem;
    }
    .chip button:hover { background: color-mix(in srgb, var(--text-color, currentColor) 12%, transparent); }
    .chip button:focus-visible { outline: 2px solid var(--accent-pri, currentColor); }
    .chip svg { height: 0.625rem; width: 0.625rem; }
    .listbox {
      position-anchor: --pf-select-field;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block;
      inset: auto;
      margin: ${GAP}px 0;
      box-sizing: border-box;
      width: anchor-size(width);
      max-height: min(16rem, calc(100vh - 2rem));
      overflow-y: auto;
      padding: 0.25rem;
      border: 1px solid color-mix(in srgb, var(--text-color, #111) 15%, transparent);
      border-radius: 0.5rem;
      background: var(--surface1, #fff);
      color: var(--text-color, #111);
      box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
      font: inherit;
      font-size: 0.875rem;
    }
    .group-label {
      color: var(--subtext-color, inherit);
      font-size: 0.75rem;
      padding: 0.5rem 0.75rem 0.25rem;
    }
    .option {
      align-items: center;
      border-radius: 0.25rem;
      cursor: pointer;
      display: flex;
      gap: 0.5rem;
      padding: 0.4375rem 0.75rem;
    }
    .option[data-active] {
      background: color-mix(in srgb, var(--accent-pri, currentColor) 15%, transparent);
      outline: 2px solid var(--accent-pri, currentColor);
      outline-offset: -2px;
    }
    .option[aria-disabled='true'] { cursor: not-allowed; opacity: 0.5; }
    .check { flex: none; height: 0.875rem; visibility: hidden; width: 0.875rem; }
    .option[aria-selected='true'] .check { visibility: visible; }
    .empty { color: var(--subtext-color, inherit); padding: 0.5rem 0.75rem; }
    @media (prefers-reduced-motion: reduce) { .chevron { transition: none; } }
  `;

  #internals: ElementInternals | undefined;
  #observer: MutationObserver | null = null;
  /** Set once a script sets `options`: the page's `<option>`s are no longer read. */
  #optionsFromScript = false;
  /** Set once the initial choice has been taken from the markup. */
  #initialised = false;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.multiple = false;
    this.disabled = false;
    this.required = false;
    this.emptyLabel = 'No matches';
    this.removeLabel = 'Remove';
    this.values = [];
    this._open = false;
    this._query = null;
    this._active = -1;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  #options: SelectOption[] = [];

  /** The choices. Setting them from script stops the element reading the page's `<option>`s. */
  get options(): SelectOption[] {
    return this.#options;
  }
  set options(options: SelectOption[]) {
    this.#optionsFromScript = true;
    this.#setOptions(options);
  }

  #setOptions(options: SelectOption[]): void {
    const old = this.#options;
    this.#options = options;
    this.requestUpdate('options', old);
  }

  get value(): string {
    return this.values[0] ?? '';
  }
  set value(value: string) {
    this.values = value === '' || value == null ? [] : [String(value)];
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
    this.#unfollow();
  }

  /** Read the page's options (and, the first time, which are selected). */
  #read(): void {
    if (this.#optionsFromScript) return;
    const { options, selected } = readOptions(this);
    this.#setOptions(options);
    // The parser may connect the element before its options arrive: take the initial choice from
    // the first read that finds any, unless the page has already set one.
    if (!this.#initialised && options.length) {
      this.#initialised = true;
      if (this.values.length) return;
      const initial = this.getAttribute('value');
      this.values = initial != null ? [initial] : this.multiple ? selected : selected.slice(-1);
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('values') || changed.has('name') || changed.has('required')) this.#syncForm();
    if (changed.has('_open')) {
      this.toggleAttribute('open', this._open);
      const list = this.#listbox;
      if (list) {
        if (this._open) list.showPopover?.();
        else list.hidePopover?.();
        if (this._open && !hasAnchorPositioning()) this.#follow();
        if (!this._open) this.#unfollow();
      }
    }
    if (this._open && (changed.has('_active') || changed.has('_open'))) {
      this.renderRoot.querySelector('[data-active]')?.scrollIntoView?.({ block: 'nearest' });
    }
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
    const input = this.#input ?? undefined;
    if (this.required && this.values.length === 0) internals.setValidity?.({ valueMissing: true }, 'Choose an option.', input);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    const { selected } = readOptions(this);
    const initial = this.getAttribute('value');
    this.values = initial != null ? [initial] : this.multiple ? selected : selected.slice(-1);
    this._query = null;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  get #input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector('input') ?? null;
  }

  get #listbox(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.listbox') ?? null;
  }

  #follow(): void {
    this.#place();
    addEventListener('scroll', this.#place, { passive: true, capture: true });
    addEventListener('resize', this.#place, { passive: true });
  }

  #unfollow(): void {
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  #place = (): void => {
    const field = this.renderRoot?.querySelector('.field');
    const list = this.#listbox;
    if (!field || !list) return;
    list.style.width = `${field.getBoundingClientRect().width}px`;
    placePanel(field, list, 'bottom', 'start', GAP);
  };

  /** The options shown for what's typed. */
  get visibleOptions(): SelectOption[] {
    const query = this._query ? fold(this._query.trim()) : '';
    return query ? this.options.filter((o) => fold(o.label).includes(query)) : this.options;
  }

  #labelOf(value: string): string {
    return this.options.find((o) => o.value === value)?.label ?? value;
  }

  #open(active?: 'first' | 'last' | 'selected'): void {
    if (this.disabled) return;
    const visible = this.visibleOptions;
    const enabled = (i: number) => !!visible[i] && !visible[i].disabled;
    let index = -1;
    if (active === 'last') index = visible.findLastIndex((o) => !o.disabled);
    else if (active === 'selected') index = visible.findIndex((o) => this.values.includes(o.value) && !o.disabled);
    if (index < 0 && active) index = visible.findIndex((o) => !o.disabled);
    this._active = enabled(index) ? index : -1;
    this._open = true;
  }

  #close(): void {
    this._open = false;
    this._active = -1;
    if (!this.multiple) this._query = null;
  }

  /** Choose (or, with `multiple`, toggle) an option. */
  #choose(option: SelectOption): void {
    if (option.disabled) return;
    if (this.multiple) {
      this.values = this.values.includes(option.value) ? this.values.filter((v) => v !== option.value) : [...this.values, option.value];
      this._query = '';
      this._active = this.visibleOptions.indexOf(option);
    } else {
      this.values = [option.value];
      this.#close();
      // The chosen label is selected, so typing replaces it.
      void this.updateComplete.then(() => this.#input?.select());
    }
    this.#changed();
  }

  #unchoose(value: string): void {
    this.values = this.values.filter((v) => v !== value);
    this.#changed();
    this.#input?.focus();
  }

  #changed(): void {
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value, values: [...this.values] }, bubbles: true }));
  }

  #move(step: 1 | -1): void {
    const visible = this.visibleOptions;
    if (!visible.some((o) => !o.disabled)) return;
    let index = this._active;
    for (let i = 0; i < visible.length; i++) {
      index = (index + step + visible.length) % visible.length;
      if (index < 0) index = visible.length - 1;
      if (!visible[index].disabled) break;
    }
    this._active = index;
  }

  #onInput = (event: Event): void => {
    event.stopPropagation(); // the element's event is pf-change
    this._query = (event.target as HTMLInputElement).value;
    this.#open('first');
  };

  #onKeydown = (event: KeyboardEvent): void => {
    const visible = this.visibleOptions;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const down = event.key === 'ArrowDown';
        if (!this._open) this.#open(event.altKey ? 'selected' : down ? (this.values.length ? 'selected' : 'first') : 'last');
        else if (event.altKey && !down) this.#close();
        else this.#move(down ? 1 : -1);
        return;
      }
      case 'Home':
      case 'End':
        if (!this._open) return; // in a closed field they move the caret
        event.preventDefault();
        this._active = event.key === 'Home' ? visible.findIndex((o) => !o.disabled) : visible.findLastIndex((o) => !o.disabled);
        return;
      case 'Enter':
        if (this._open && visible[this._active]) {
          event.preventDefault();
          this.#choose(visible[this._active]);
        }
        return;
      case 'Escape':
        if (this._open) {
          event.preventDefault();
          event.stopPropagation();
          this.#close();
        } else if (this._query) {
          event.preventDefault();
          event.stopPropagation();
          this._query = this.multiple ? '' : null;
        }
        return;
      case 'Backspace':
        if (this.multiple && !this._query && this.values.length) {
          this.#unchoose(this.values[this.values.length - 1]);
        }
        return;
      case 'Tab':
        if (this._open) this.#close();
        return;
    }
  };

  /** Focus from outside selects the single select's label, so typing replaces it. */
  #onFocusIn = (event: FocusEvent): void => {
    const from = event.relatedTarget as Node | null;
    if (from && (this.renderRoot.contains(from) || this.contains(from))) return;
    if (!this.multiple && this._query === null) this.#input?.select();
  };

  #onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && (this.renderRoot.contains(next) || this.contains(next))) return;
    if (this._open) this.#close();
    else if (!this.multiple) this._query = null;
    else this._query = '';
  };

  #onFieldPointerDown = (event: PointerEvent): void => {
    if ((event.composedPath()[0] as Element).closest?.('.chip button')) return;
    const onInput = event.composedPath()[0] === this.#input;
    if (!onInput) event.preventDefault(); // keep focus in the input
    this.#input?.focus();
    // In the text a click places the caret: it opens the list but never closes it.
    if (!this._open) this.#open('selected');
    else if (!onInput) this.#close();
  };

  protected override render() {
    const visible = this.visibleOptions;
    const active = visible[this._active];
    const optionId = (option: SelectOption) => `option-${this.options.indexOf(option)}`;
    const single = !this.multiple && this.values.length ? this.#labelOf(this.value) : '';
    const shown = this._query ?? single;
    let lastGroup: string | undefined;
    const rows = visible.map((option, index) => {
      const heading = option.group !== undefined && option.group !== lastGroup
        ? html`<div class="group-label" role="presentation">${option.group}</div>` : nothing;
      lastGroup = option.group;
      const selected = this.values.includes(option.value);
      return html`${heading}<div class="option" part="option" role="option" id=${optionId(option)}
        aria-selected=${selected ? 'true' : 'false'} aria-disabled=${option.disabled ? 'true' : nothing}
        ?data-active=${index === this._active} @pointerdown=${(e: Event) => e.preventDefault()}
        @click=${() => this.#choose(option)}>
        <svg class="check" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.5 12 13 4.5"/></svg>
        <span>${option.group ? html`<span class="sr">${option.group}: </span>` : nothing}${option.label}</span></div>`;
    });
    return html`
      <label class="label" part="label" id="label" for="input">${this.label}</label>
      <div class="field" part="field" @pointerdown=${this.#onFieldPointerDown} @focusin=${this.#onFocusIn} @focusout=${this.#onFocusOut}>
        ${this.multiple
          ? this.values.map((value) => html`<span class="chip" part="chip">${this.#labelOf(value)}<button type="button"
              aria-label=${`${this.removeLabel} ${this.#labelOf(value)}`} @click=${() => this.#unchoose(value)}>
              <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></button></span>`)
          : nothing}
        <input id="input" part="input" type="text" role="combobox" autocomplete="off" spellcheck="false"
          aria-autocomplete="list" aria-controls="listbox" aria-expanded=${this._open ? 'true' : 'false'}
          aria-activedescendant=${this._open && active ? optionId(active) : nothing}
          aria-describedby=${this.multiple && this.values.length ? 'chosen' : nothing}
          ?disabled=${this.disabled} ?required=${this.required}
          placeholder=${(this.multiple ? this.values.length === 0 : !single) && this.placeholder ? this.placeholder : nothing}
          .value=${live(shown)} @input=${this.#onInput} @keydown=${this.#onKeydown} @change=${(e: Event) => e.stopPropagation()} />
        <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>
      </div>
      ${this.multiple ? html`<span class="sr" id="chosen">${this.values.length} chosen</span>` : nothing}
      <div class="listbox" part="listbox" id="listbox" role="listbox" popover="manual" aria-labelledby="label"
        aria-multiselectable=${this.multiple ? 'true' : nothing}>
        ${rows}${visible.length ? nothing : html`<div class="empty">${this.emptyLabel}</div>`}
      </div>
      <span class="sr" role="status">${this._open && this._query ? (visible.length ? `${visible.length} ${visible.length === 1 ? 'result' : 'results'}` : this.emptyLabel) : ''}</span>
    `;
  }
}

if (!customElements.get('pf-select')) customElements.define('pf-select', PfSelect);

declare global {
  interface HTMLElementTagNameMap {
    'pf-select': PfSelect;
  }
}
