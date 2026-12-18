import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel } from './place';
import { fold, readOptions, type SelectOption } from './options';
import './pf-tooltip';
import { groupCorners, groupCornersReset } from './group-corners';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { select } from './messages/select';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...select };

export { readOptions, type SelectOption };

const GAP = 4;

/** An option as `options` accepts it: a label defaults to the value; `children` makes a group. */
export interface PfISelectOptionInput {
  value: string;
  label?: string;
  disabled?: boolean;
  group?: string;
  children?: PfISelectOptionInput[];
}

/** How a multiple select shows what's chosen: chips in the field, or a count badge. */
export type PfSelectionDisplay = 'chips' | 'count';

/** A row of the list: an option, or the entry that offers what was typed (`allow-custom`). */
type Entry = SelectOption & { custom?: boolean };

/** Flatten `children` groups into options that carry their group's label. */
const normalise = (list: PfISelectOptionInput[]): SelectOption[] =>
  list.flatMap((o) =>
    o.children?.length
      ? o.children.map((c) => ({ value: c.value, label: c.label ?? c.value, disabled: !!(o.disabled || c.disabled), group: o.label ?? o.value }))
      : [{ value: o.value, label: o.label ?? o.value, disabled: o.disabled, group: o.group }],
  );

/**
 * @category Form Controls
 * @description A select, one value or several: a combobox (ARIA's select-only pattern, or with
 * `typeahead` the list-autocomplete pattern, where typing narrows the choices), self-contained. The
 * page writes plain `<option>`s (and `<optgroup>`s) as its content, as for a native select, so the
 * choices are in the server HTML; or sets `options` from script. The element renders its own label,
 * hint, field, listbox, error and, for `multiple`, the chosen values as removable chips (or a count),
 * in shadow DOM. The listbox is a popover beside the field (CSS anchor positioning, placed by the
 * element where that's missing).
 *
 * Keyboard: Down and Up (or Alt+Down) open the list and move; Home and End jump while it's open;
 * Enter (and Space, without `typeahead`) chooses; Esc closes; Tab closes. Without `typeahead`,
 * typing letters moves to the option starting with them. With `typeahead`, typing filters and
 * opens the list. Backspace in an empty field removes the last chosen value (`multiple`).
 * Form-associated: submits `name` once per value; `required` is checked (not while `readonly`).
 * @slot - `<option>` and `<optgroup>` elements (not rendered: the element draws its own list).
 * @slot label - Extra content in the label, after its text.
 * @slot input-actions - Actions in the field, before the chevron (icons, buttons).
 * @prop label - Its name, shown above the field unless `hide-label` (or `selection-display="count"`).
 * @prop hideLabel - Keeps the label for screen readers only (`hide-label`).
 * @prop placeholder - Hint text when nothing is chosen.
 * @prop typeahead - The field is a text input that filters the choices.
 * @prop multiple - Several values: chips in the field, the list stays open.
 * @prop selectionDisplay - With `multiple`: `chips` (default) or `count`, a badge with how many (`selection-display`).
 * @prop value - The chosen value (the first, with `multiple`). Setting it chooses that value.
 * @prop values - Every chosen value, in the order chosen.
 * @prop options - The choices. Read from the `<option>`s; set it to replace them from script (`children` make groups).
 * @prop name, disabled, required - As on a form field.
 * @prop readonly - Shows the value; it can be focused but not changed.
 * @prop invalid - Shows the field as invalid, with `error-text` below it (`aria-invalid`).
 * @prop hintText, errorText, infoText - Help below the label, an error below the field, a tooltip by the label.
 * @prop clearable - A button that clears the choice (all values, with `multiple`).
 * @prop keepOpen - A single select's list stays open after choosing (`keep-open`).
 * @prop allowCustom - With `typeahead`: offers what was typed as a value of its own (`allow-custom`).
 * @prop maxRenderedOptions - Shows at most this many matches, then a row saying how many more (`max-rendered-options`).
 * @prop menuMaxHeight - The list's maximum height, a CSS length (`menu-max-height`).
 * @prop searchDebounceMs - Waits this long after typing before filtering and `pf-search-change` (`search-debounce-ms`).
 * @prop emptyLabel, noOptionsLabel, moreLabel, customLabel, removeLabel, clearLabel, infoLabel - Texts, for translation.
 * @event pf-change - The choice changed; `detail` is `{ value, values }`. Bubbles, composed.
 * @event pf-search-change - What's typed changed (after the debounce); `detail` is `{ query }`. Bubbles, composed.
 * @csspart head, label, info, hint, field, input, clear, badge, listbox, option, chip, error
 */
export class PfSelect extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    placeholder: { type: String },
    typeahead: { type: Boolean, reflect: true },
    multiple: { type: Boolean, reflect: true },
    selectionDisplay: { type: String, attribute: 'selection-display' },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    hintText: { type: String, attribute: 'hint-text' },
    errorText: { type: String, attribute: 'error-text' },
    infoText: { type: String, attribute: 'info-text' },
    clearable: { type: Boolean },
    keepOpen: { type: Boolean, attribute: 'keep-open' },
    allowCustom: { type: Boolean, attribute: 'allow-custom' },
    maxRenderedOptions: { type: Number, attribute: 'max-rendered-options' },
    menuMaxHeight: { type: String, attribute: 'menu-max-height' },
    searchDebounceMs: { type: Number, attribute: 'search-debounce-ms' },
    emptyLabel: { type: String, attribute: 'empty-label' },
    noOptionsLabel: { type: String, attribute: 'no-options-label' },
    moreLabel: { type: String, attribute: 'more-label' },
    customLabel: { type: String, attribute: 'custom-label' },
    removeLabel: { type: String, attribute: 'remove-label' },
    clearLabel: { type: String, attribute: 'clear-label' },
    infoLabel: { type: String, attribute: 'info-label' },
    values: { attribute: false },
    _open: { state: true },
    _query: { state: true },
    _search: { state: true },
    _active: { state: true },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare placeholder: string | undefined;
  declare typeahead: boolean;
  declare multiple: boolean;
  declare selectionDisplay: PfSelectionDisplay;
  declare name: string | undefined;
  declare disabled: boolean;
  declare required: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare hintText: string | undefined;
  declare errorText: string | undefined;
  declare infoText: string | undefined;
  declare clearable: boolean;
  declare keepOpen: boolean;
  declare allowCustom: boolean;
  declare maxRenderedOptions: number | undefined;
  declare menuMaxHeight: string | undefined;
  declare searchDebounceMs: number;
  declare emptyLabel: string | undefined;
  declare noOptionsLabel: string | undefined;
  declare moreLabel: string | undefined;
  declare customLabel: string | undefined;
  declare removeLabel: string | undefined;
  declare clearLabel: string | undefined;
  declare infoLabel: string | undefined;
  declare values: string[];
  declare _open: boolean;
  /** What's in the field while typing; null while the single-select field shows its chosen label. */
  declare _query: string | null;
  /** The text the list is filtered by: `_query` once the debounce has passed. */
  declare _search: string;
  /** Index into the visible entries of the one keyboard focus is on. */
  declare _active: number;

  static override styles = [css`
    :host { display: flex; flex-direction: column; color: var(--token-text-foreground, var(--text-color, inherit)); font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    :host([disabled]) { opacity: 0.5; pointer-events: none; }
    .head { align-items: center; display: flex; gap: 0.25rem; margin-bottom: 0.25rem; }
    .head:empty { display: none; }
    .label { display: block; font-weight: 500; }
    .required { color: var(--pf-error-color, #b91c1c); margin-inline-start: 0.125rem; }
    .hint { color: var(--token-text-muted, var(--subtext-color, inherit)); display: block; font-size: 0.75rem; margin: -0.125rem 0 0.25rem; }
    .error { color: var(--pf-error-color, #b91c1c); display: block; font-size: 0.75rem; margin-top: 0.25rem; }
    .info {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: help;
      display: inline-flex;
      height: 1.125rem;
      justify-content: center;
      opacity: 0.7;
      padding: 0;
      width: 1.125rem;
    }
    .info:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .info svg { height: 0.875rem; width: 0.875rem; }
    .head.empty { margin: 0; position: absolute; }
    .hidden-label, .sr {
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
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      ${groupCorners('var(--token-input-radius, 0.375rem)')}
      box-sizing: border-box;
      cursor: pointer;
      display: flex;
      flex-grow: 1;
      flex-wrap: wrap;
      gap: 0.25rem;
      min-height: 2.125rem;
      padding: 0.1875rem 0.375rem 0.1875rem 0.5rem;
      position: relative;
    }
    :host([typeahead]) .field { cursor: text; }
    .field:focus-within { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); outline: 1px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    :host([invalid]) .field { border-color: var(--pf-error-color, #b91c1c); }
    :host([invalid]) .field:focus-within { outline-color: var(--pf-error-color, #b91c1c); }
    :host([readonly]) .field {
      background: var(--pf-field-readonly-bg, transparent);
      border-color: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 10%, transparent);
      cursor: default;
    }
    input {
      background: none;
      border: 0;
      color: inherit;
      flex: 1 1 4rem;
      font: inherit;
      min-width: 4rem;
      outline: none;
      padding: 0.25rem 0;
      text-overflow: ellipsis;
    }
    :host(:not([typeahead])) input { caret-color: transparent; cursor: pointer; }
    :host([readonly]) input { cursor: default; }
    input::placeholder { color: color-mix(in srgb, currentColor 60%, transparent); }
    .trail { align-items: center; display: flex; gap: 0.125rem; margin-inline-start: auto; }
    .clear {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 1.5rem;
      justify-content: center;
      padding: 0;
      width: 1.5rem;
    }
    .clear:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); }
    .clear:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .clear svg { height: 0.75rem; width: 0.75rem; }
    .chevron {
      flex: none;
      height: 1rem;
      margin: 0 0.25rem;
      opacity: 0.7;
      pointer-events: none;
      transition: rotate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out);
      width: 1rem;
    }
    :host([open]) .chevron { rotate: 180deg; }
    .badge {
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      border-radius: 9999px;
      color: var(--token-surface-background, var(--body-background-color, #fff));
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.25rem;
      min-width: 1.25rem;
      padding: 0 0.375rem;
      text-align: center;
    }
    .chip {
      align-items: center;
      background: var(--pf-chip-bg, var(--token-surface-0, var(--surface2, color-mix(in srgb, currentColor 8%, transparent))));
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 15%, transparent);
      border-radius: 9999px;
      display: inline-flex;
      font-size: 0.8125rem;
      gap: 0.125rem;
      line-height: 1.25rem;
      padding: 0 0.125rem 0 0.5rem;
      white-space: nowrap;
    }
    :host([readonly]) .chip { padding-inline-end: 0.5rem; }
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
    .chip button:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); }
    .chip button:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .chip svg { height: 0.625rem; width: 0.625rem; }
    .listbox {
      position-anchor: --pf-select-field;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block;
      inset: auto;
      margin: ${GAP}px 0;
      box-sizing: border-box;
      width: anchor-size(width);
      max-height: var(--pf-select-menu-max-height, min(16rem, calc(100vh - 2rem)));
      overflow-y: auto;
      padding: 0.25rem;
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 15%, transparent);
      border-radius: 0.5rem;
      background: var(--token-surface-1, var(--surface1, #fff));
      color: var(--token-text-foreground, var(--text-color, #111));
      box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
      font: inherit;
      font-size: 0.875rem;
    }
    .group-label {
      color: var(--token-text-muted, var(--subtext-color, inherit));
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
      background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 15%, transparent);
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: -2px;
    }
    .option[aria-disabled='true'] { cursor: not-allowed; opacity: 0.5; }
    .check { flex: none; height: 0.875rem; visibility: hidden; width: 0.875rem; }
    .option[aria-selected='true'] .check { visibility: visible; }
    .empty, .more { color: var(--token-text-muted, var(--subtext-color, inherit)); padding: 0.5rem 0.75rem; }
    .more { border-top: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 10%, transparent); font-size: 0.75rem; }
    @media (prefers-reduced-motion: reduce) { .chevron { transition: none; } }
  `, groupCornersReset];

  #internals: ElementInternals | undefined;
  #observer: MutationObserver | null = null;
  /** Set once a script sets `options`: the page's `<option>`s are no longer read. */
  #optionsFromScript = false;
  /** Set once the initial choice has been taken from the markup. */
  #initialised = false;
  #searchTimer: ReturnType<typeof setTimeout> | undefined;
  /** Letters typed in a select without `typeahead`, to move to the option they start. */
  #typed = '';
  #typedAt = 0;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.typeahead = false;
    this.multiple = false;
    this.selectionDisplay = 'chips';
    this.disabled = false;
    this.required = false;
    this.readonly = false;
    this.invalid = false;
    this.clearable = false;
    this.keepOpen = false;
    this.allowCustom = false;
    this.searchDebounceMs = 0;
    this.values = [];
    this._open = false;
    this._query = null;
    this._search = '';
    this._active = -1;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  #options: SelectOption[] = [];

  /** The choices. Setting them from script stops the element reading the page's `<option>`s. */
  get options(): SelectOption[] {
    return this.#options;
  }
  set options(options: PfISelectOptionInput[]) {
    this.#optionsFromScript = true;
    this.#setOptions(normalise(options ?? []));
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
    this.#cancelSearch();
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
    if (changed.has('values') || changed.has('name') || changed.has('required') || changed.has('readonly')) this.#syncForm();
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
    // As for native fields, a read-only field is barred from validation.
    if (this.required && !this.readonly && this.values.length === 0) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.chooseOption, input);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    const { selected } = readOptions(this);
    const initial = this.getAttribute('value');
    this.values = initial != null ? [initial] : this.multiple ? selected : selected.slice(-1);
    this.#clearQuery();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof FormData) this.values = state.getAll(this.name ?? '').filter((v): v is string => typeof v === 'string');
    else if (typeof state === 'string') this.values = [state];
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

  get #editable(): boolean {
    return this.typeahead && !this.readonly && !this.disabled;
  }

  get #countDisplay(): boolean {
    return this.multiple && this.selectionDisplay === 'count';
  }

  /** Every option matching what's typed. */
  get #matches(): SelectOption[] {
    const query = this._search ? fold(this._search.trim()) : '';
    return query ? this.options.filter((o) => fold(o.label).includes(query)) : this.options;
  }

  /** What was typed, when `allow-custom` offers it: no option already has it as value or label. */
  get #customText(): string {
    if (!this.allowCustom || !this.#editable) return '';
    const text = this._search.trim();
    if (!text) return '';
    const lowered = text.toLowerCase();
    const taken = this.options.some((o) => o.value.toLowerCase() === lowered || o.label.toLowerCase() === lowered);
    return taken ? '' : text;
  }

  /** The rows shown for what's typed: the matches (up to `max-rendered-options`), then the custom entry. */
  get visibleOptions(): Entry[] {
    const matches = this.#matches;
    const cap = this.maxRenderedOptions;
    const shown: Entry[] = cap != null && cap >= 0 ? matches.slice(0, cap) : [...matches];
    const custom = this.#customText;
    if (custom) shown.push({ value: custom, label: `${(this.customLabel ?? this.#i18n.t.use)} "${custom}"`, custom: true });
    return shown;
  }

  /** A chosen value's label (the value itself when no option has it). */
  #labelOf(value: string): string {
    return this.options.find((o) => o.value === value)?.label ?? value;
  }

  /** What the single-select field shows: the chosen label, or a value no option has only with `allow-custom`. */
  get #shownLabel(): string {
    if (this.multiple || !this.values.length) return '';
    const option = this.options.find((o) => o.value === this.value);
    return option ? option.label : this.allowCustom ? this.value : '';
  }

  #open(active?: 'first' | 'last' | 'selected'): void {
    if (this.disabled || this.readonly) return;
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
    this.#clearQuery();
  }

  /** Forget what was typed: the single select shows its choice again. */
  #clearQuery(): void {
    this.#cancelSearch();
    this._query = this.multiple ? '' : null;
    this._search = '';
  }

  #cancelSearch(): void {
    if (this.#searchTimer === undefined) return;
    clearTimeout(this.#searchTimer);
    this.#searchTimer = undefined;
  }

  /** Filter by `text` and say so; the keyboard moves to the first match. */
  #applySearch(text: string): void {
    this._search = text;
    if (this._open) this._active = this.visibleOptions.findIndex((o) => !o.disabled);
    this.dispatchEvent(new CustomEvent('pf-search-change', { detail: { query: text }, bubbles: true, composed: true }));
  }

  /** Apply a debounced keystroke early, so Enter acts on what's on screen. */
  #flushSearch(): void {
    if (this.#searchTimer === undefined) return;
    this.#cancelSearch();
    this.#applySearch(this._query ?? '');
  }

  /** Choose (or, with `multiple`, toggle) an option. */
  #choose(option: Entry): void {
    if (option.disabled || this.readonly) return;
    if (this.multiple) {
      this.values = this.values.includes(option.value) ? this.values.filter((v) => v !== option.value) : [...this.values, option.value];
      this.#clearQuery();
      const index = this.visibleOptions.findIndex((o) => o.value === option.value);
      this._active = index >= 0 ? index : this.visibleOptions.findIndex((o) => !o.disabled);
    } else {
      this.values = [option.value];
      if (this.keepOpen) {
        this.#clearQuery();
        this._active = this.visibleOptions.findIndex((o) => o.value === option.value);
      } else {
        this.#close();
      }
      // The chosen label is selected, so typing replaces it.
      if (this.#editable) void this.updateComplete.then(() => this.#input?.select());
    }
    this.#changed();
  }

  #unchoose(value: string): void {
    if (this.readonly) return;
    this.values = this.values.filter((v) => v !== value);
    this.#changed();
    this.#input?.focus();
  }

  #clear = (): void => {
    this.values = [];
    this.#cancelSearch();
    this._query = this.multiple ? '' : null;
    if (this._search) this.#applySearch('');
    this.#changed();
    this.#input?.focus();
  };

  #changed(): void {
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value, values: [...this.values] }, bubbles: true, composed: true }));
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

  /** Without `typeahead`: move to the next option starting with the letters typed in the last half second. */
  #jump(char: string): void {
    const now = Date.now();
    this.#typed = now - this.#typedAt > 500 ? char : this.#typed + char;
    this.#typedAt = now;
    const visible = this.visibleOptions;
    // One letter, or the same letter pressed again, moves on from the current option (cycling);
    // different letters refine the match from it.
    const repeated = [...this.#typed].every((c) => c === this.#typed[0]);
    const query = fold(repeated ? this.#typed[0] : this.#typed);
    const start = repeated ? this._active + 1 : Math.max(this._active, 0);
    for (let i = 0; i < visible.length; i++) {
      const index = (start + i) % visible.length;
      if (!visible[index].disabled && fold(visible[index].label).startsWith(query)) {
        if (!this._open) this.#open();
        this._active = index;
        return;
      }
    }
  }

  #onInput = (event: Event): void => {
    event.stopPropagation(); // the element's events are pf-change and pf-search-change
    const text = (event.target as HTMLInputElement).value;
    this._query = text;
    this.#cancelSearch();
    if (!this._open) this.#open('first');
    if (!this.searchDebounceMs) {
      this.#applySearch(text);
      return;
    }
    this.#searchTimer = setTimeout(() => {
      this.#searchTimer = undefined;
      this.#applySearch(text);
    }, this.searchDebounceMs);
  };

  #onKeydown = (event: KeyboardEvent): void => {
    if (this.readonly || this.disabled) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        this.#flushSearch();
        const down = event.key === 'ArrowDown';
        if (!this._open) this.#open(event.altKey ? 'selected' : down ? (this.values.length ? 'selected' : 'first') : 'last');
        else if (event.altKey && !down) this.#close();
        else this.#move(down ? 1 : -1);
        return;
      }
      case 'Home':
      case 'End': {
        if (!this._open) return; // in a closed field they move the caret
        event.preventDefault();
        const visible = this.visibleOptions;
        this._active = event.key === 'Home' ? visible.findIndex((o) => !o.disabled) : visible.findLastIndex((o) => !o.disabled);
        return;
      }
      case 'Enter': {
        this.#flushSearch();
        const visible = this.visibleOptions;
        if (this._open && visible[this._active]) {
          event.preventDefault();
          this.#choose(visible[this._active]);
        } else if (!this._open && !this.#editable) {
          event.preventDefault();
          this.#open('selected');
        }
        return;
      }
      case 'Escape':
        if (this._open) {
          event.preventDefault();
          event.stopPropagation();
          this.#close();
        } else if (this._query) {
          event.preventDefault();
          event.stopPropagation();
          this.#clearQuery();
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
    if (this.#editable || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    // A select without typeahead: Space chooses (unless it continues a word being typed), letters move.
    if (event.key === ' ' && Date.now() - this.#typedAt > 500) {
      event.preventDefault();
      const visible = this.visibleOptions;
      if (this._open && visible[this._active]) this.#choose(visible[this._active]);
      else if (!this._open) this.#open('selected');
      return;
    }
    event.preventDefault();
    this.#jump(event.key);
  };

  /** Focus from outside selects the typeahead field's label, so typing replaces it. */
  #onFocusIn = (event: FocusEvent): void => {
    const from = event.relatedTarget as Node | null;
    if (from && (this.renderRoot.contains(from) || this.contains(from))) return;
    if (this.#editable && !this.multiple && this._query === null) this.#input?.select();
  };

  #onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && (this.renderRoot.contains(next) || this.contains(next))) return;
    if (this._open) this.#close();
    else this.#clearQuery();
  };

  #onFieldPointerDown = (event: PointerEvent): void => {
    const field = event.currentTarget as Element;
    const path = event.composedPath();
    // Buttons (chips, clear) and the page's actions handle their own presses.
    for (const node of path) {
      if (node === field) break;
      if (node instanceof Element && (node.localName === 'button' || node.classList.contains('actions'))) return;
    }
    const onInput = path[0] === this.#input;
    if (!onInput) event.preventDefault(); // keep focus in the input
    this.#input?.focus();
    if (this.readonly) return;
    // In typeahead text a click places the caret: it opens the list but never closes it.
    if (!this._open) this.#open('selected');
    else if (!onInput || !this.#editable) this.#close();
  };

  protected renderHead() {
    const hidden = this.hideLabel || this.#countDisplay;
    // A hidden label with no info button leaves no row (and no gap above the field).
    return html`<div class=${hidden && !this.infoText ? 'head empty' : 'head'} part="head"><label class=${hidden ? 'label hidden-label' : 'label'} part="label" id="label" for="input"
        >${this.label}<slot name="label"></slot>${this.required && !this.readonly ? html`<span class="required" aria-hidden="true">*</span>` : nothing}</label
      >${this.infoText
        ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" data-name="select-info" aria-label=${(this.infoLabel ?? this.#i18n.t.moreInfo)}
            ><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25V11M8 5h.01"/></svg></button
            ><span>${this.infoText}</span></pf-tooltip>`
        : nothing}</div>
      ${this.hintText && !this.#countDisplay ? html`<span class="hint" part="hint" id="hint" data-name="select-hint">${this.hintText}</span>` : nothing}`;
  }

  protected renderField(active: Entry | undefined, optionId: (option: Entry) => string) {
    const single = this.#shownLabel;
    const shown = this._query ?? single;
    const chips = this.multiple && !this.#countDisplay;
    const showError = this.invalid && !!this.errorText;
    const describedBy = [
      this.hintText && !this.#countDisplay ? 'hint' : '',
      showError ? 'error' : '',
      this.multiple && this.values.length ? 'chosen' : '',
    ].filter(Boolean).join(' ');
    const placeholder = this.#countDisplay || (this.multiple ? this.values.length === 0 : !single) ? this.placeholder : undefined;
    const canClear = this.clearable && this.values.length > 0 && !this.readonly && !this.disabled;
    const interactive = !this.readonly && !this.disabled;
    return html`<div class="field" part="field" data-name="select-input-container"
        @pointerdown=${this.#onFieldPointerDown} @focusin=${this.#onFocusIn} @focusout=${this.#onFocusOut}>
        ${chips
          ? this.values.map((value) => html`<span class="chip" part="chip" data-name="select-chip">${this.#labelOf(value)}${this.readonly
              ? nothing
              : html`<button type="button" aria-label=${format(this.#i18n.t.removeItem, { label: this.removeLabel ?? this.#i18n.t.remove, item: this.#labelOf(value) })} @click=${() => this.#unchoose(value)}>
                  <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></button>`}</span>`)
          : nothing}
        <input id="input" part="input" data-name="select-input" type="text" role="combobox" autocomplete="off" spellcheck="false"
          aria-haspopup="listbox" aria-autocomplete=${this.#editable ? 'list' : nothing}
          aria-controls="listbox" aria-expanded=${this._open ? 'true' : 'false'}
          aria-activedescendant=${this._open && active ? optionId(active) : nothing}
          aria-describedby=${describedBy || nothing}
          aria-required=${this.required ? 'true' : nothing} aria-readonly=${this.readonly ? 'true' : nothing}
          aria-invalid=${this.invalid ? 'true' : nothing}
          ?readonly=${!this.#editable} ?disabled=${this.disabled}
          placeholder=${placeholder ?? nothing}
          .value=${live(shown)}
          @input=${this.#onInput} @keydown=${this.#onKeydown} @change=${(e: Event) => e.stopPropagation()} />
        ${this.#countDisplay && this.values.length
          ? html`<span class="badge" part="badge" data-name="select-count-badge" aria-hidden="true">${this.values.length}</span>`
          : nothing}
        <div class="trail">
          ${canClear
            ? html`<button type="button" class="clear" part="clear" data-name="select-clear-main" aria-label=${(this.clearLabel ?? this.#i18n.t.clearSelection)} @click=${this.#clear}>
                <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg></button>`
            : nothing}
          <span class="actions"><slot name="input-actions"></slot></span>
          ${interactive
            ? html`<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>`
            : nothing}
        </div>
      </div>
      ${this.multiple ? html`<span class="sr" id="chosen">${format(this.#i18n.t.chosenCount, { n: this.values.length })}</span>` : nothing}
      ${showError ? html`<span class="error" part="error" id="error" data-name="select-error">${this.errorText}</span>` : nothing}`;
  }

  protected renderListbox(visible: Entry[], optionId: (option: Entry) => string) {
    const matches = this.#matches;
    const cap = this.maxRenderedOptions;
    const hidden = cap != null && cap >= 0 ? Math.max(0, matches.length - cap) : 0;
    let lastGroup: string | undefined;
    const rows = visible.map((option, index) => {
      const heading = option.group !== undefined && option.group !== lastGroup
        ? html`<div class="group-label" role="presentation">${option.group}</div>` : nothing;
      lastGroup = option.group;
      const selected = !option.custom && this.values.includes(option.value);
      return html`${heading}<div class="option" part="option" role="option" id=${optionId(option)}
        data-name=${option.custom ? 'select-custom-option' : 'select-menu-option'}
        aria-selected=${selected ? 'true' : 'false'} aria-disabled=${option.disabled ? 'true' : nothing}
        ?data-active=${index === this._active} @pointerdown=${(e: Event) => e.preventDefault()}
        @click=${() => this.#choose(option)}>
        <svg class="check" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.5 12 13 4.5"/></svg>
        <span>${option.group ? html`<span class="sr">${option.group}: </span>` : nothing}${option.label}</span></div>`;
    });
    let empty: unknown = nothing;
    if (!this.options.length && !visible.length) empty = html`<div class="empty" data-name="no-options-available">${(this.noOptionsLabel ?? this.#i18n.t.noOptions)}</div>`;
    else if (!visible.length) empty = html`<div class="empty" data-name="no-results-found">${(this.emptyLabel ?? this.#i18n.t.noMatches)}</div>`;
    return html`<div class="listbox" part="listbox" id="listbox" role="listbox" popover="manual" aria-labelledby="label"
        aria-multiselectable=${this.multiple ? 'true' : nothing}
        style=${this.menuMaxHeight ? `--pf-select-menu-max-height: ${this.menuMaxHeight}` : nothing}>
        ${rows}${empty}${hidden ? html`<div class="more" role="presentation" data-name="select-more-matches">${hidden} ${(this.moreLabel ?? this.#i18n.t.moreMatches)}</div>` : nothing}
      </div>`;
  }

  protected override render() {
    const visible = this.visibleOptions;
    const active = visible[this._active];
    const optionId = (option: Entry) => (option.custom ? 'option-custom' : `option-${this.options.indexOf(option)}`);
    const total = this.#matches.length + (this.#customText ? 1 : 0);
    return html`
      ${this.renderHead()}
      ${this.renderField(active, optionId)}
      ${this.renderListbox(visible, optionId)}
      <span class="sr" role="status">${this._open && this._search ? (total ? `${total} ${total === 1 ? 'result' : 'results'}` : (this.emptyLabel ?? this.#i18n.t.noMatches)) : ''}</span>
    `;
  }
}

if (!customElements.get('pf-select')) customElements.define('pf-select', PfSelect);

declare global {
  interface HTMLElementTagNameMap {
    'pf-select': PfSelect;
  }
}
