import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { rangeProgress } from './pf-slider-progress';
import './pf-tooltip';

import { LocaleController } from './i18n';
import { common } from './messages/common';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common };

export { rangeProgress };

/**
 * @category Form Controls
 * @description A labelled range slider: a native `input[type=range]` in
 * shadow DOM with its label, a filled track and the value beside it. Fires `pf-change` while it
 * moves; set `value` to move it from the page. Takes part in forms (`name`), like a native input.
 * @slot label - A label with markup, instead of `label`.
 * @prop label - Names the slider (always: with `hide-label` it is read but not shown).
 * @prop hide-label - The label is for screen readers only; the track takes its place.
 * @prop value - The number. Clamped to min and max and snapped to the step.
 * @prop min - Default 0.
 * @prop max - Default 100.
 * @prop step - Default 1.
 * @prop disabled - Can't be moved.
 * @prop name - Its form field name.
 * @prop suffix - Shown after the value (`px`, `%`).
 * @prop hide-value - No value readout.
 * @prop decimal-places - The most decimals the value keeps (default 0; a fractional `step` raises it to its own).
 * @prop show-minmax - Min and max under the track's ends.
 * @prop ticks - A mark at each step under the track (when there are at most 100 steps).
 * @prop number-input - A number field to type the value, instead of the readout.
 * @prop input-position - `after` (default) or `before` the track: where the number field sits.
 * @prop readonly - Shown and focusable, but the value can't change.
 * @prop required - Marks the label with an asterisk.
 * @prop invalid - Shows it as invalid, with `error-text` under it (`aria-invalid`).
 * @prop hintText, infoText, warningText, errorText - Help under the label, a tooltip by the label, a
 * warning and an error under the field.
 * @prop infoLabel - The info button's name, for translation. Default "More information".
 * @event pf-change - The user moved it or typed a value; `detail.value` (a number). Bubbles. Setting `value` doesn't fire it.
 * @csspart field, head, label, info, hint, value, track, input, ticks, minmax, number, warning, error
 */
export class PfSlider extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    suffix: { type: String },
    hideValue: { type: Boolean, attribute: 'hide-value', reflect: true },
    decimalPlaces: { type: Number, attribute: 'decimal-places' },
    showMinmax: { type: Boolean, attribute: 'show-minmax' },
    ticks: { type: Boolean },
    numberInput: { type: Boolean, attribute: 'number-input', reflect: true },
    inputPosition: { type: String, attribute: 'input-position', reflect: true },
    readonly: { type: Boolean, reflect: true },
    required: { type: Boolean },
    invalid: { type: Boolean, reflect: true },
    hintText: { type: String, attribute: 'hint-text' },
    infoText: { type: String, attribute: 'info-text' },
    warningText: { type: String, attribute: 'warning-text' },
    errorText: { type: String, attribute: 'error-text' },
    infoLabel: { type: String, attribute: 'info-label' },
  };
  declare label: string | undefined;
  declare hideLabel: boolean;
  declare value: number;
  declare min: number;
  declare max: number;
  declare step: number;
  declare disabled: boolean;
  declare name: string | undefined;
  declare suffix: string | undefined;
  declare hideValue: boolean;
  declare decimalPlaces: number;
  declare showMinmax: boolean;
  declare ticks: boolean;
  declare numberInput: boolean;
  declare inputPosition: 'before' | 'after';
  declare readonly: boolean;
  declare required: boolean;
  declare invalid: boolean;
  declare hintText: string | undefined;
  declare infoText: string | undefined;
  declare warningText: string | undefined;
  declare errorText: string | undefined;
  declare infoLabel: string | undefined;

  static override styles = css`
    :host {
      display: block;
      color: var(--token-text-foreground, var(--text-color, inherit));
      font-size: 0.75rem;
      line-height: 1rem;
    }
    :host([disabled]) { opacity: 0.5; }
    .row {
      display: grid;
      grid-template-columns: 1fr var(--pf-slider-value-width, 30px) var(--pf-slider-width, 100px);
      align-items: center;
    }
    :host([hide-value]) .row { grid-template-columns: 1fr var(--pf-slider-width, 100px); }
    :host([hide-label]) .row { grid-template-columns: var(--pf-slider-value-width, 30px) 1fr; }
    :host([hide-label][hide-value]) .row { grid-template-columns: 1fr; }
    /* With a number field: label, track, field (or label, field, track). */
    :host([number-input]) .row { grid-template-columns: 1fr var(--pf-slider-width, 100px) auto; }
    :host([number-input][input-position='before']) .row { grid-template-columns: 1fr auto var(--pf-slider-width, 100px); }
    :host([number-input][hide-label]) .row { grid-template-columns: 1fr auto; }
    :host([number-input][hide-label][input-position='before']) .row { grid-template-columns: auto 1fr; }
    :host([number-input][input-position='before']) .number { order: -1; margin: 0 0.5rem 0 0; }
    :host([number-input][input-position='before']) .head { order: -2; }
    .head { display: flex; align-items: center; gap: 0.25rem; min-width: 0; }
    .required { color: var(--pf-error-color, #b91c1c); margin-inline-start: 0.125rem; }
    .info {
      display: inline-flex;
      padding: 0;
      border: 0;
      background: none;
      color: var(--subtext-color, inherit);
      cursor: help;
    }
    .info:focus-visible { outline: 2px solid var(--accent-pri, currentColor); border-radius: 50%; }
    .info svg { width: 0.875rem; height: 0.875rem; }
    .hint, .warning, .error { display: block; margin-top: 0.25rem; }
    .hint { color: var(--subtext-color, inherit); }
    .warning { color: var(--pf-warning-color, #b45309); }
    .error { color: var(--pf-error-color, #b91c1c); }
    .track { display: flex; flex-direction: column; min-width: 0; }
    /* Marks and ends line up with the thumb's centre, 8px in from each end. */
    .ticks {
      height: 4px;
      margin: 2px 8px 0;
      background: repeating-linear-gradient(to right, var(--surface3, #ccc) 0 1px, transparent 1px calc(100% / var(--_steps)));
      background-size: calc(100% + 1px) 100%;
    }
    .minmax {
      display: flex;
      justify-content: space-between;
      color: var(--subtext-color, inherit);
      font-variant-numeric: tabular-nums;
    }
    .number {
      box-sizing: border-box;
      width: var(--pf-slider-input-width, 4.5rem);
      margin-left: 0.5rem;
      padding: 0.125rem 0.25rem;
      border: 1px solid var(--surface3, #ccc);
      border-radius: 0.25rem;
      background: var(--surface1, Field);
      color: inherit;
      font: inherit;
      font-variant-numeric: tabular-nums;
    }
    .number:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 1px; }
    :host([invalid]) input[type='range'] { outline: 1px solid var(--pf-error-color, #b91c1c); outline-offset: 2px; }
    :host([invalid]) .number { border-color: var(--pf-error-color, #b91c1c); }
    :host([readonly]) input[type='range'] { cursor: default; }
    :host([hide-label]) .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .value {
      padding-right: 0.5rem;
      font-variant-numeric: tabular-nums;
      text-align: right;
      white-space: nowrap;
    }
    input[type='range'] {
      appearance: none;
      width: 100%;
      min-width: 0;
      height: 16px;
      margin: 0;
      padding: 0;
      border-radius: 8px;
      background: linear-gradient(
        to right,
        var(--token-state-active-accent, var(--accent-pri, currentColor)) var(--pf-progress, 0%),
        var(--token-border-muted, var(--surface3, #ccc)) var(--pf-progress, 0%)
      );
      font: inherit;
    }
    input:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    input:disabled { cursor: not-allowed; }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--token-color-brand-primary, var(--accent-sec, transparent));
      cursor: pointer;
    }
    input::-moz-range-thumb {
      width: 16px;
      height: 16px;
      border: 0;
      border-radius: 50%;
      background: var(--token-color-brand-primary, var(--accent-sec, transparent));
      cursor: pointer;
    }
    @media (prefers-reduced-motion: no-preference) {
      input::-webkit-slider-thumb { transition: transform var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out); }
      input::-moz-range-thumb { transition: transform var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out); }
      input:not(:disabled)::-webkit-slider-thumb:hover { transform: scale(1.2); }
      input:not(:disabled)::-moz-range-thumb:hover { transform: scale(1.2); }
    }
  `;

  #internals: ElementInternals | undefined;

  constructor() {
    super();
    this.hideLabel = false;
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.disabled = false;
    this.hideValue = false;
    this.decimalPlaces = 0;
    this.showMinmax = false;
    this.ticks = false;
    this.numberInput = false;
    this.inputPosition = 'after';
    this.readonly = false;
    this.required = false;
    this.invalid = false;
    // Form participation where the browser supports it (not in every test DOM).
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The decimals a value keeps: `decimal-places`, or more if the step needs them. */
  get #decimals(): number {
    const stepDecimals = (String(this.step).split('.')[1] ?? '').length;
    return Math.max(stepDecimals, Number.isFinite(this.decimalPlaces) ? Math.max(0, Math.floor(this.decimalPlaces)) : 0);
  }

  /** The value as the native input holds it: within min and max, on a step from min. */
  #clamped(n: number = Number(this.value)): number {
    const lo = Math.min(this.min, this.max);
    const clamped = Math.min(this.max, Math.max(lo, Number.isFinite(n) ? n : lo));
    if (!(this.step > 0)) return clamped;
    const decimals = this.#decimals;
    const snapped = lo + Math.round((clamped - lo) / this.step) * this.step;
    return Number(Math.min(this.max, snapped).toFixed(decimals));
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (['value', 'min', 'max', 'step', 'decimalPlaces'].some((key) => changed.has(key as keyof PfSlider))) {
      const clamped = this.#clamped();
      if (clamped !== this.value) this.value = clamped;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('name')) this.#internals?.setFormValue?.(String(this.value));
  }

  /** The form was reset: back to the value it started with. */
  formResetCallback(): void {
    const initial = this.getAttribute('value');
    this.value = initial === null ? this.min : Number(initial);
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  #onInput = (event: Event): void => {
    event.stopPropagation(); // the element's event is pf-change; the native input event stays inside
    const input = event.target as HTMLInputElement;
    if (this.readonly) {
      input.value = String(this.value);
      return;
    }
    this.#set(Number(input.value));
  };

  /** Typing in the number field: a complete number in range applies at once; the rest waits for `change`. */
  #onNumberInput = (event: Event): void => {
    event.stopPropagation();
    const text = (event.target as HTMLInputElement).value;
    const n = Number(text);
    if (text.trim() === '' || !Number.isFinite(n) || n < Math.min(this.min, this.max) || n > this.max) return;
    this.#set(n);
  };

  /** Leaving (or Enter in) the number field: clamp what was typed and show it. */
  #onNumberChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const n = Number(input.value);
    if (input.value.trim() !== '' && Number.isFinite(n)) this.#set(n);
    input.value = String(this.value);
  };

  #set(n: number): void {
    const next = this.#clamped(n);
    if (next === this.value) return;
    this.value = next;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value }, bubbles: true }));
  }

  protected override render() {
    const value = String(this.value);
    const progress = rangeProgress({ value, min: String(this.min), max: String(this.max) });
    const steps = this.step > 0 ? Math.round(Math.abs(this.max - this.min) / this.step) : 0;
    const showError = this.invalid && !!this.errorText;
    const describedBy = [this.hintText ? 'hint' : '', this.warningText ? 'warning' : '', showError ? 'error' : ''].filter(Boolean).join(' ');
    const valueText = this.suffix ? `${value}${this.suffix}` : nothing;
    return html`
      <div class="row" part="field">
        <div class="head" part="head">
          <label class="label" part="label" id="label" for="range"><slot name="label">${this.label}</slot>${this.required
            ? html`<span class="required" aria-hidden="true">*</span>`
            : nothing}</label>
          ${this.infoText
            ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" aria-label=${(this.infoLabel ?? this.#i18n.t.moreInfo)}
                ><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25V11M8 5h.01"/></svg></button
                ><span>${this.infoText}</span></pf-tooltip>`
            : nothing}
        </div>
        ${this.hideValue || this.numberInput
          ? nothing
          : html`<span class="value" part="value" aria-hidden="true">${value}${this.suffix ?? ''}</span>`}
        <div class="track" part="track">
          <input id="range" part="input" type="range" min=${this.min} max=${this.max} step=${this.step}
            .value=${live(value)} ?disabled=${this.disabled} style="--pf-progress: ${progress}"
            aria-valuetext=${valueText} aria-describedby=${describedBy || nothing}
            aria-readonly=${this.readonly ? 'true' : nothing} aria-invalid=${this.invalid ? 'true' : nothing}
            @input=${this.#onInput} @change=${(e: Event) => e.stopPropagation()} />
          ${this.ticks && steps > 0 && steps <= 100
            ? html`<div class="ticks" part="ticks" aria-hidden="true" style="--_steps: ${steps}"></div>`
            : nothing}
          ${this.showMinmax
            ? html`<div class="minmax" part="minmax" aria-hidden="true"><span>${this.min}</span><span>${this.max}</span></div>`
            : nothing}
        </div>
        ${this.numberInput
          ? html`<input class="number" part="number" type="number" inputmode="decimal" min=${this.min} max=${this.max} step=${this.step}
              .value=${live(value)} ?disabled=${this.disabled} ?readonly=${this.readonly} ?required=${this.required}
              aria-labelledby="label" aria-describedby=${describedBy || nothing} aria-invalid=${this.invalid ? 'true' : nothing}
              @input=${this.#onNumberInput} @change=${this.#onNumberChange} />`
          : nothing}
      </div>
      ${this.hintText ? html`<span class="hint" part="hint" id="hint">${this.hintText}</span>` : nothing}
      ${this.warningText ? html`<span class="warning" part="warning" id="warning">${this.warningText}</span>` : nothing}
      ${showError ? html`<span class="error" part="error" id="error">${this.errorText}</span>` : nothing}
    `;
  }
}

if (!customElements.get('pf-slider')) customElements.define('pf-slider', PfSlider);

declare global {
  interface HTMLElementTagNameMap {
    'pf-slider': PfSlider;
  }
}
