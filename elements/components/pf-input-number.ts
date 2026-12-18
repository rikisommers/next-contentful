import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfInputBase } from './input-base';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { inputNumber } from './messages/input-number';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...inputNumber };

/** How many decimals a number has as written (`0.25` → 2, `1e-3` → 3). */
const decimalsIn = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  const [mantissa, exponent] = String(value).toLowerCase().split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent ?? 0));
};

/** The decimals a value keeps: `decimal-places`, raised to the step's own (a 0.5 step keeps one). */
export const effectiveDecimals = (places: number | undefined, step: number | undefined): number =>
  Math.max(0, places ?? 0, decimalsIn(Number(step ?? 1)));

/** Rounds to the decimals and keeps it within `min` and `max`. */
export function normalizeNumber(value: number, { min, max, decimals }: { min?: number; max?: number; decimals: number }): number {
  let n = Number(value.toFixed(decimals));
  if (min !== undefined && n < min) n = min;
  if (max !== undefined && n > max) n = max;
  return n;
}

const MINUS = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 8h9"/></svg>`;
const PLUS = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 8h9M8 3.5v9"/></svg>`;

/**
 * @category Form Controls
 * @description A number input, self-contained, on the same base as `pf-input` (label, hint, info
 * tooltip, error, form association). Minus and plus buttons sit either side of the field (`hide-buttons`
 * leaves the browser's own arrows). The user's value is rounded to `decimal-places` (0 by default:
 * whole numbers; a fractional `step` raises it) and kept within `min` and `max` when it's committed
 * (a button, or leaving the field); a value set from script is shown as it is.
 * @prop value - The number, as text ("" when empty). `valueAsNumber` reads it as a number (null when empty).
 * @prop min, max, step - The range and the buttons' step (default 1).
 * @prop decimalPlaces - The most decimals the user's value keeps (`decimal-places`, default 0).
 * @prop hideButtons - No minus and plus buttons (`hide-buttons`).
 * @prop label, hideLabel, name, placeholder, required, readonly, disabled, invalid, hintText, errorText, infoText - As on `pf-input`.
 * @prop decreaseLabel, increaseLabel - The buttons' names (`decrease-label`, `increase-label`), for translation.
 * @slot label, input-actions - As on `pf-input`.
 * @event pf-change - The user changed the number: `{ value }`, a number or null when empty. Bubbles, composed.
 * @csspart head, label, info, hint, field, input, decrease, increase, error
 */
export class PfInputNumber extends PfInputBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfInputBase.properties,
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    decimalPlaces: { type: Number, attribute: 'decimal-places' },
    hideButtons: { type: Boolean, attribute: 'hide-buttons' },
    decreaseLabel: { type: String, attribute: 'decrease-label' },
    increaseLabel: { type: String, attribute: 'increase-label' },
  };
  declare min: number | undefined;
  declare max: number | undefined;
  declare step: number | undefined;
  declare decimalPlaces: number;
  declare hideButtons: boolean;
  declare decreaseLabel: string | undefined;
  declare increaseLabel: string | undefined;

  static override styles = [
    PfInputBase.baseStyles,
    css`
      .control { font-variant-numeric: tabular-nums; text-align: right; }
      .step {
        align-items: center;
        background: none;
        border: 0;
        color: inherit;
        cursor: pointer;
        display: inline-flex;
        flex: none;
        justify-content: center;
        padding: 0;
        width: 2rem;
      }
      .trail { padding: 0; }
      .decrease { border-inline-end: 1px solid var(--token-input-border-color, color-mix(in srgb, currentColor 20%, transparent)); }
      .increase { border-inline-start: 1px solid var(--token-input-border-color, color-mix(in srgb, currentColor 20%, transparent)); }
      .step:hover:not(:disabled) { background: color-mix(in srgb, currentColor 8%, transparent); }
      .step:disabled { cursor: default; opacity: 0.35; }
      .step:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
      .step svg { height: 0.875rem; width: 0.875rem; }
      :host(:not([hide-buttons])) .control { appearance: textfield; -moz-appearance: textfield; }
      :host(:not([hide-buttons])) .control::-webkit-inner-spin-button,
      :host(:not([hide-buttons])) .control::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
    `,
  ];

  constructor() {
    super();
    this.decimalPlaces = 0;
    this.hideButtons = false;
  }

  /** The value as a number; null when empty or not a number. */
  get valueAsNumber(): number | null {
    if (this.value === '' || this.value == null) return null;
    const n = Number(this.value);
    return Number.isFinite(n) ? n : null;
  }
  set valueAsNumber(n: number | null) {
    this.value = n == null || !Number.isFinite(n) ? '' : String(n);
  }

  get #decimals(): number {
    return effectiveDecimals(this.decimalPlaces, this.step);
  }

  #commit(n: number | null): void {
    const next = n == null ? null : normalizeNumber(n, { min: this.min, max: this.max, decimals: this.#decimals });
    const text = next == null ? '' : String(next);
    if (text !== this.value) this.value = text;
    // The field may hold what was typed ("1.239"): show the committed value.
    const control = this.control as HTMLInputElement | null;
    if (control && control.value !== text) control.value = text;
    this.emitChange({ value: next });
  }

  #onInput = (event: Event): void => {
    event.stopPropagation();
    const raw = (event.target as HTMLInputElement).value;
    this.value = raw;
    this.emitChange({ value: this.valueAsNumber });
  };

  #onChange = (event: Event): void => {
    event.stopPropagation();
    const raw = (event.target as HTMLInputElement).value;
    this.#commit(raw === '' ? null : Number(raw));
  };

  #stepBy(direction: 1 | -1): void {
    if (this.readonly || this.disabled) return;
    const step = this.step && this.step > 0 ? this.step : 1;
    const current = this.valueAsNumber ?? (direction > 0 ? (this.min ?? 0) - step : (this.max ?? 0) + step);
    this.#commit(current + direction * step);
  }

  protected renderControl() {
    const n = this.valueAsNumber;
    const buttons = !this.hideButtons && !this.readonly && !this.disabled;
    const atMin = n != null && this.min !== undefined && n <= this.min;
    const atMax = n != null && this.max !== undefined && n >= this.max;
    const decimals = this.#decimals;
    return this.renderField(
      html`<input id="control" class="control" part="input" data-name="input" type="number" inputmode=${decimals ? 'decimal' : 'numeric'}
        .value=${live(this.value ?? '')} name=${this.name ?? nothing} placeholder=${this.placeholder ?? nothing}
        min=${this.min ?? nothing} max=${this.max ?? nothing} step=${this.step ?? (decimals ? 10 ** -decimals : nothing)}
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onInput} @change=${this.#onChange} />`,
      buttons
        ? html`<button type="button" class="step decrease" part="decrease" data-name="input-subtract" aria-label=${(this.decreaseLabel ?? this.#i18n.t.decrease)} ?disabled=${atMin}
            tabindex="-1" @click=${() => this.#stepBy(-1)}>${MINUS}</button>`
        : nothing,
      buttons
        ? html`<button type="button" class="step increase" part="increase" data-name="input-add" aria-label=${(this.increaseLabel ?? this.#i18n.t.increase)} ?disabled=${atMax}
            tabindex="-1" @click=${() => this.#stepBy(1)}>${PLUS}</button>`
        : nothing,
    );
  }
}

if (!customElements.get('pf-input-number')) customElements.define('pf-input-number', PfInputNumber);

declare global {
  interface HTMLElementTagNameMap {
    'pf-input-number': PfInputNumber;
  }
}
