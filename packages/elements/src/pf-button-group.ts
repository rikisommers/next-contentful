import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { nextIndex } from './keys';
import './pf-tooltip';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { buttonGroup } from './messages/button-group';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...buttonGroup };

/** One choice in a `pf-button-group`. */
export interface ButtonGroupOption {
  value: string;
  /** Its text; with an icon only (an `icon-<value>` slot) it names the button instead. */
  label?: string;
  disabled?: boolean;
}

/** What `pf-change` carries. */
export interface ButtonGroupChangeDetail {
  /** The chosen value (one choice), or the value pressed (several). */
  value: string;
  /** Every pressed value, in option order (several); `[value]` for one choice. */
  values: string[];
  /** The index of the option pressed. */
  index: number;
}

/**
 * @category Form Controls
 * @description A row of joined buttons to choose from, self-contained: one choice (a radio group:
 * one Tab stop, arrows move and choose, like native radios) or, with `multiple`, several (toggle
 * buttons, each a Tab stop, `aria-pressed`). The label, hint, info tooltip, error and buttons are in
 * shadow DOM. The choices are the page's `<option>`s (their text the label, `value`, `disabled`,
 * `selected`; `label` names an icon-only one), read and watched, or `options` from script. It's
 * form-associated: inside a `<form>` it submits as `name` (each pressed value with `multiple`).
 * @slot - `<option>`s: the choices. Not rendered.
 * @slot icon-<value> - An icon for the option with that value (decorative); an option with no text
 *   is named by its `label`.
 * @prop options - The choices (`ButtonGroupOption[]`); set it to replace the page's `<option>`s.
 * @prop value - The chosen value (one choice). Reflected.
 * @prop values - The pressed values (`multiple`).
 * @prop multiple - Several can be pressed at once.
 * @prop label - Names the group, shown above it.
 * @prop hintText, infoText, errorText - Help under the label (`hint-text`), a tooltip on an info
 *   button by the label (`info-text`), and an error under the group (`error-text`, shown with `invalid`).
 * @prop infoLabel - The info button's name (`info-label`, default "More information").
 * @prop invalid - Marks it invalid and shows `error-text`.
 * @prop disabled - None can be pressed.
 * @prop name - Its form field name.
 * @event pf-change - The user changed the choice: `{ value, values, index }`. Bubbles.
 * @csspart group, button, icon, label, head, info, hint, error
 */
export class PfButtonGroup extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;

  static override properties = {
    value: { type: String, reflect: true },
    multiple: { type: Boolean, reflect: true },
    label: { type: String },
    hintText: { type: String, attribute: 'hint-text' },
    infoText: { type: String, attribute: 'info-text' },
    infoLabel: { type: String, attribute: 'info-label' },
    errorText: { type: String, attribute: 'error-text' },
    invalid: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    _values: { state: true },
    _focus: { state: true },
    _read: { state: true },
  };
  declare value: string;
  declare multiple: boolean;
  declare label: string | undefined;
  declare hintText: string | undefined;
  declare infoText: string | undefined;
  declare infoLabel: string | undefined;
  declare errorText: string | undefined;
  declare invalid: boolean;
  declare disabled: boolean;
  declare name: string | undefined;
  declare _values: string[];
  /** The index with the Tab stop (one choice). */
  declare _focus: number;
  /** The options read from the page; a new array when they change. */
  declare _read: ButtonGroupOption[];

  static override styles = css`
    :host { color: var(--text-color, inherit); display: inline-block; font-size: 0.875rem; }
    :host([disabled]) { opacity: 0.55; }
    .head { align-items: center; display: flex; gap: 0.25rem; margin-bottom: 0.25rem; }
    .label { font-weight: 500; }
    .info {
      background: none;
      border: 0;
      color: var(--subtext-color, inherit);
      cursor: help;
      display: inline-flex;
      padding: 0;
    }
    .info:focus-visible { border-radius: 50%; outline: 2px solid var(--accent-pri, currentColor); }
    .info svg { height: 0.875rem; width: 0.875rem; }
    .hint, .error { display: block; font-size: 0.8125rem; }
    .hint { color: var(--subtext-color, inherit); margin-bottom: 0.375rem; }
    .error { color: var(--pf-field-error, #b91c1c); margin-top: 0.25rem; }
    .group {
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, var(--body-background-color, transparent)));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0.5rem;
      display: inline-flex;
      gap: 2px;
      padding: 2px;
    }
    :host([invalid]) .group { border-color: var(--pf-field-error, #b91c1c); }
    button {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      justify-content: center;
      min-height: 1.75rem;
      min-width: 1.75rem;
      padding: 0.25rem 0.75rem;
      transition: background-color var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out);
    }
    button:hover:not(:disabled) { background: color-mix(in srgb, var(--text-color, currentColor) 10%, transparent); }
    button:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 1px; }
    button:is([aria-checked='true'], [aria-pressed='true']) {
      background: var(--pf-button-group-active-bg, var(--accent-pri, currentColor));
      color: var(--pf-button-group-active-fg, var(--text-on-accent, #fff));
    }
    button:disabled { cursor: not-allowed; opacity: 0.5; }
    button.icon-only { padding: 0.25rem; }
    .icon { display: inline-flex; }
    .icon:empty { display: none; }
    ::slotted([slot^='icon-']) { height: 1rem; width: 1rem; }
    ::slotted(option) { display: none; }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }
  `;

  #internals: ElementInternals | undefined;
  #observer: MutationObserver | null = null;
  #options: ButtonGroupOption[] | undefined;

  constructor() {
    super();
    this.value = '';
    this.multiple = false;
    this.invalid = false;
    this.disabled = false;
    this._values = [];
    this._focus = -1;
    this._read = [];
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The choices: `options` when set, else the page's `<option>`s. */
  get options(): ButtonGroupOption[] {
    return this.#options ?? this._read;
  }
  set options(options: ButtonGroupOption[] | undefined) {
    this.#options = options;
    this.requestUpdate();
  }

  /** The pressed values (`multiple`). */
  get values(): string[] {
    return this.multiple ? [...this._values] : this.value ? [this.value] : [];
  }
  set values(values: string[]) {
    this._values = [...(values ?? [])];
  }

  /** The buttons to show; the switch shows its own two. */
  protected items(): ButtonGroupOption[] {
    return this.options;
  }

  /** What `pf-change` carries; the switch says it differently. */
  protected changeDetail(index: number): unknown {
    const items = this.items();
    return { value: items[index].value, values: this.values, index } satisfies ButtonGroupChangeDetail;
  }

  /** What the form gets. */
  protected formValue(): string | FormData | null {
    if (!this.multiple) return this.value || null;
    const data = new FormData();
    for (const v of this._values) data.append(this.name ?? '', v);
    return this.name ? data : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ['value', 'disabled', 'label', 'selected'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  /** Reads the page's `<option>`s; the first time, their `selected` sets the starting choice. */
  #first = true;
  #read(): void {
    const options = [...this.querySelectorAll<HTMLOptionElement>(':scope > option')];
    this._read = options.map((o) => {
      const text = o.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      const option: ButtonGroupOption = { value: o.value, label: text || o.getAttribute('label') || undefined };
      if (o.disabled) option.disabled = true;
      return option;
    });
    if (this.#first && options.length) {
      this.#first = false;
      const selected = options.filter((o) => o.hasAttribute('selected')).map((o) => o.value);
      if (selected.length) {
        if (this.multiple && !this._values.length) this._values = selected;
        else if (!this.multiple && !this.value) this.value = selected[0];
      }
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('_values') || changed.has('multiple') || changed.has('name')) {
      this.#internals?.setFormValue?.(this.formValue());
    }
  }

  formResetCallback(): void {
    this.value = '';
    this._values = [];
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  /** Whether the option at an index is pressed. */
  protected isOn(value: string): boolean {
    return this.multiple ? this._values.includes(value) : this.value === value;
  }

  #press(index: number): void {
    const option = this.items()[index];
    if (!option || option.disabled || this.disabled) return;
    if (this.multiple) {
      const order = this.items().map((o) => o.value);
      const on = this._values.includes(option.value);
      this._values = on
        ? this._values.filter((v) => v !== option.value)
        : order.filter((v) => v === option.value || this._values.includes(v));
    } else {
      if (this.value === option.value) return;
      this.value = option.value;
    }
    this._focus = index;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: this.changeDetail(index), bubbles: true }));
  }

  /** One choice: arrows move to the next enabled option and choose it, as radios do. */
  #onKeydown = (event: KeyboardEvent): void => {
    if (this.multiple || this.disabled) return;
    const items = this.items();
    const enabled = items.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
    const at = enabled.indexOf(this.#tabStop(items));
    const next = nextIndex(event.key, Math.max(0, at), enabled.length);
    if (next === null) return;
    event.preventDefault();
    const index = enabled[next];
    this.#press(index);
    this._focus = index;
    this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(`button[data-index="${index}"]`)?.focus());
  };

  /** One choice: the chosen option has the Tab stop, else the first enabled one. */
  #tabStop(items: ButtonGroupOption[]): number {
    const chosen = items.findIndex((o) => o.value === this.value && !o.disabled);
    if (chosen >= 0) return chosen;
    if (this._focus >= 0 && items[this._focus] && !items[this._focus].disabled) return this._focus;
    return items.findIndex((o) => !o.disabled);
  }

  protected override render() {
    const items = this.items();
    const stop = this.multiple ? -1 : this.#tabStop(items);
    const showError = this.invalid && !!this.errorText;
    const describedBy = [this.hintText ? 'hint' : '', showError ? 'error' : ''].filter(Boolean).join(' ');
    const head = this.label || this.infoText
      ? html`<div class="head" part="head">
          ${this.label ? html`<span class="label" part="label" id="label">${this.label}</span>` : nothing}
          ${this.infoText
            ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" aria-label=${(this.infoLabel ?? this.#i18n.t.moreInfo)}>
                <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.75M8 5h.01"/></svg>
              </button><span>${this.infoText}</span></pf-tooltip>`
            : nothing}
        </div>`
      : nothing;
    return html`
      ${head}
      ${this.hintText ? html`<span class="hint" part="hint" id="hint">${this.hintText}</span>` : nothing}
      <div class="group" part="group" role=${this.multiple ? 'group' : 'radiogroup'}
        aria-labelledby=${this.label ? 'label' : nothing} aria-describedby=${describedBy || nothing}
        aria-invalid=${this.invalid ? 'true' : nothing} aria-disabled=${this.disabled ? 'true' : nothing}
        @keydown=${this.#onKeydown}>
        ${items.map((option, index) => {
          const on = this.isOn(option.value);
          const iconOnly = !this.#hasText(option);
          return html`<button type="button" part="button" data-index=${index} data-value=${option.value}
            class=${iconOnly ? 'icon-only' : ''}
            role=${this.multiple ? nothing : 'radio'}
            aria-checked=${this.multiple ? nothing : String(on)}
            aria-pressed=${this.multiple ? String(on) : nothing}
            aria-label=${iconOnly && option.label ? option.label : nothing}
            tabindex=${this.multiple ? nothing : index === stop ? '0' : '-1'}
            ?disabled=${this.disabled || !!option.disabled}
            @click=${() => this.#press(index)}>
            <span class="icon" part="icon" aria-hidden="true"><slot name=${`icon-${option.value}`}></slot></span>
            ${iconOnly ? nothing : html`<span>${option.label ?? option.value}</span>`}
          </button>`;
        })}
      </div>
      ${showError ? html`<span class="error" part="error" id="error">${this.errorText}</span>` : nothing}
      <slot></slot>
    `;
  }

  /** An option shows text unless it has an icon and no text of its own. */
  #hasText(option: ButtonGroupOption): boolean {
    const icon = this.querySelector(`:scope > [slot="${CSS.escape(`icon-${option.value}`)}"]`);
    if (!icon) return true;
    const el = [...this.querySelectorAll<HTMLOptionElement>(':scope > option')].find((o) => o.value === option.value);
    return el ? !!el.textContent?.trim() : !!option.label && !this.#options;
  }
}

/**
 * @category Form Controls
 * @description An Off/On choice as two joined buttons (a radio group), self-contained: a
 * `pf-button-group` with its own two options. Use it where a choice should show both states
 * plainly; for a setting that applies at once, the `pf-field` switch is the lighter option.
 * @prop checked - On. Reflected.
 * @prop onLabel, offLabel - The buttons' text (`on-label`, `off-label`; default "On" and "Off").
 * @prop label, hintText, infoText, errorText, invalid, disabled, name - As `pf-button-group`.
 * @event pf-change - The user switched it: `{ checked }`. Bubbles.
 */
export class PfButtonSwitch extends PfButtonGroup {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfButtonGroup.properties,
    checked: { type: Boolean, reflect: true },
    onLabel: { type: String, attribute: 'on-label' },
    offLabel: { type: String, attribute: 'off-label' },
  };
  declare checked: boolean;
  declare onLabel: string | undefined;
  declare offLabel: string | undefined;

  constructor() {
    super();
    this.checked = false;
  }

  protected override items(): ButtonGroupOption[] {
    return [
      { value: 'off', label: (this.offLabel ?? this.#i18n.t.off) },
      { value: 'on', label: (this.onLabel ?? this.#i18n.t.on) },
    ];
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // `checked` is the truth; the group's `value` follows it, and a press sets it back.
    if (changed.has('value') && this.value && this.value !== (this.checked ? 'on' : 'off')) this.checked = this.value === 'on';
    this.value = this.checked ? 'on' : 'off';
  }

  protected override changeDetail(): unknown {
    return { checked: this.value === 'on' };
  }

  protected override formValue(): string | null {
    return this.checked ? 'on' : null;
  }

  override formResetCallback(): void {
    this.checked = false;
  }
}

if (!customElements.get('pf-button-group')) customElements.define('pf-button-group', PfButtonGroup);
if (!customElements.get('pf-button-switch')) customElements.define('pf-button-switch', PfButtonSwitch);

declare global {
  interface HTMLElementTagNameMap {
    'pf-button-group': PfButtonGroup;
    'pf-button-switch': PfButtonSwitch;
  }
}
