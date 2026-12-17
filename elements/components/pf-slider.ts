import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { rangeProgress } from './pf-slider-progress';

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
 * @event pf-change - The user moved it; `detail.value` (a number). Bubbles. Setting `value` doesn't fire it.
 * @csspart field, label, value, input
 */
export class PfSlider extends PfComponent {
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

  static override styles = css`
    :host {
      display: block;
      color: var(--token-text-foreground, var(--text-color, inherit));
      font-size: 0.75rem;
      line-height: 1rem;
    }
    :host([disabled]) { opacity: 0.5; }
    label {
      display: grid;
      grid-template-columns: 1fr var(--pf-slider-value-width, 30px) var(--pf-slider-width, 100px);
      align-items: center;
    }
    :host([hide-value]) label { grid-template-columns: 1fr var(--pf-slider-width, 100px); }
    :host([hide-label]) label { grid-template-columns: var(--pf-slider-value-width, 30px) 1fr; }
    :host([hide-label][hide-value]) label { grid-template-columns: 1fr; }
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
    input {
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
    // Form participation where the browser supports it (not in every test DOM).
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The value as the native input holds it: within min and max, on a step from min. */
  #clamped(): number {
    const n = Number(this.value);
    const lo = Math.min(this.min, this.max);
    const clamped = Math.min(this.max, Math.max(lo, Number.isFinite(n) ? n : lo));
    if (!(this.step > 0)) return clamped;
    const decimals = (String(this.step).split('.')[1] ?? '').length;
    const snapped = lo + Math.round((clamped - lo) / this.step) * this.step;
    return Number(Math.min(this.max, snapped).toFixed(decimals));
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('min') || changed.has('max') || changed.has('step')) {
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
    this.value = Number((event.target as HTMLInputElement).value);
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value }, bubbles: true }));
  };

  protected override render() {
    const value = String(this.value);
    const progress = rangeProgress({ value, min: String(this.min), max: String(this.max) });
    return html`
      <label part="field">
        <span class="label" part="label"><slot name="label">${this.label}</slot></span>
        ${this.hideValue
          ? nothing
          : html`<span class="value" part="value" aria-hidden="true">${value}${this.suffix ?? ''}</span>`}
        <input part="input" type="range" min=${this.min} max=${this.max} step=${this.step}
          .value=${live(value)} ?disabled=${this.disabled} style="--pf-progress: ${progress}"
          aria-valuetext=${this.suffix ? `${value}${this.suffix}` : nothing} @input=${this.#onInput} />
      </label>
    `;
  }
}

if (!customElements.get('pf-slider')) customElements.define('pf-slider', PfSlider);

declare global {
  interface HTMLElementTagNameMap {
    'pf-slider': PfSlider;
  }
}
