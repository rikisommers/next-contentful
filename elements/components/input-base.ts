/**
 * The base the text-like form controls share (`pf-input`, `pf-input-number`, `pf-input-date`,
 * `pf-input-time`, `pf-textarea`): the label (with a required marker, a `label` slot and an info
 * tooltip), the hint, the error, the field box with its trailing `input-actions` slot, read-only and
 * disabled states, form association and validity. Each element renders its own control.
 * @module elements/components/input-base
 */
import { css, html, nothing, type TemplateResult } from 'lit';
import { PfComponent } from './component';
import './pf-tooltip';

/** What every input's `pf-change` carries. */
export interface PfInputChangeDetail<T = string> {
  value: T;
}

export abstract class PfInputBase extends PfComponent {
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
    placeholder: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    hintText: { type: String, attribute: 'hint-text' },
    errorText: { type: String, attribute: 'error-text' },
    infoText: { type: String, attribute: 'info-text' },
    infoLabel: { type: String, attribute: 'info-label' },
    _rangeError: { state: true },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare name: string | undefined;
  declare value: string;
  declare placeholder: string | undefined;
  declare disabled: boolean;
  declare required: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare hintText: string | undefined;
  declare errorText: string | undefined;
  declare infoText: string | undefined;
  declare infoLabel: string;
  /** The element's own error (a value outside `min` and `max`), shown once the field is left. */
  declare _rangeError: string;

  static baseStyles = css`
    :host { display: block; color: var(--token-text-foreground, var(--text-color, inherit)); font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    :host([disabled]) { opacity: 0.5; }
    .head { align-items: center; display: flex; gap: 0.25rem; margin-bottom: 0.25rem; }
    .label { display: block; font-weight: 500; }
    .required { color: var(--token-text-error, var(--pf-error-color, #b91c1c)); margin-inline-start: 0.125rem; }
    .hint { color: var(--token-text-muted, var(--subtext-color, inherit)); display: block; font-size: 0.75rem; margin: -0.125rem 0 0.25rem; }
    .error { color: var(--token-text-error, var(--pf-error-color, #b91c1c)); display: block; font-size: 0.75rem; margin-top: 0.25rem; }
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
    .info svg { height: 0.875rem; width: 0.875rem; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .field {
      align-items: stretch;
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      border-radius: var(--token-input-radius, 0.375rem);
      box-sizing: border-box;
      color: var(--token-input-color, inherit);
      display: flex;
      min-height: var(--token-input-height, 2.125rem);
      overflow: hidden;
    }
    .field:focus-within {
      border-color: var(--token-input-focus-border-color, var(--token-state-active-accent, var(--accent-pri, currentColor)));
      outline: 1px solid var(--token-input-focus-border-color, var(--token-state-active-accent, var(--accent-pri, currentColor)));
    }
    :host([invalid]) .field, .field[data-range-error] { border-color: var(--token-border-error, var(--pf-error-color, #b91c1c)); }
    :host([readonly]) .field { background: var(--pf-field-readonly-bg, var(--token-input-readonly-background, transparent)); }
    :host([disabled]) .field { background: var(--token-input-disabled-bg, inherit); color: var(--token-input-disabled-color, inherit); cursor: not-allowed; }
    .control {
      background: none;
      border: 0;
      box-sizing: border-box;
      color: inherit;
      flex: 1;
      font: inherit;
      min-width: 0;
      outline: none;
      padding: var(--token-input-py, 0.375rem) var(--token-input-px-lg, 0.5rem);
      width: 100%;
    }
    .control::placeholder { color: var(--token-text-muted, var(--subtext-color, inherit)); opacity: 0.8; }
    .control:disabled { cursor: not-allowed; }
    .trail { align-items: center; display: flex; flex: none; gap: 0.125rem; padding-inline-end: 0.25rem; }
    .actions { display: contents; }
    .icon-button {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      flex: none;
      justify-content: center;
      min-height: 1.5rem;
      min-width: 1.5rem;
      opacity: 0.75;
      padding: 0;
    }
    .icon-button:hover:not(:disabled) { background: color-mix(in srgb, currentColor 10%, transparent); opacity: 1; }
    .icon-button:disabled { cursor: default; opacity: 0.35; }
    .icon-button svg { height: 0.875rem; width: 0.875rem; }
    :is(.info, .icon-button):focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
  `;

  #internals: ElementInternals | undefined;
  /** The value when the form was loaded (or last reset), for `formResetCallback`. */
  #initial: string | null = null;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.value = '';
    this.disabled = false;
    this.required = false;
    this.readonly = false;
    this.invalid = false;
    this.infoLabel = 'More information';
    this._rangeError = '';
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The native control inside (input or textarea). */
  protected get control(): HTMLInputElement | HTMLTextAreaElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement | HTMLTextAreaElement>('#control') ?? null;
  }

  /** The control's validity, as a form sees it. */
  get validity(): ValidityState | undefined {
    return this.#internals?.validity;
  }

  /** The browser's message for the control's validity. */
  get validationMessage(): string {
    return this.#internals?.validationMessage ?? '';
  }

  checkValidity(): boolean {
    return this.#internals?.checkValidity?.() ?? true;
  }

  reportValidity(): boolean {
    return this.#internals?.reportValidity?.() ?? true;
  }

  override focus(options?: FocusOptions): void {
    this.control?.focus(options);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#initial === null) this.#initial = this.getAttribute('value') ?? '';
  }

  protected override updated(_changed?: Map<PropertyKey, unknown>): void {
    this.syncForm();
  }

  /** Writes the value to the form and mirrors the control's validity (plus the range error). */
  protected syncForm(): void {
    const internals = this.#internals;
    if (!internals) return;
    internals.setFormValue?.(this.value === '' ? null : this.value);
    const control = this.control;
    if (!control) return;
    if (this._rangeError) internals.setValidity?.({ customError: true }, this._rangeError, control);
    else if (!control.validity.valid) internals.setValidity?.(control.validity, control.validationMessage, control);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    this.value = this.#initial ?? '';
    this._rangeError = '';
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  /** Fires `pf-change` with `{ value }` (or the element's own detail). */
  protected emitChange(detail: object): void {
    this.dispatchEvent(new CustomEvent('pf-change', { detail, bubbles: true, composed: true }));
  }

  /** The ids of the hint and error, for `aria-describedby`. */
  protected get describedBy(): string {
    return [this.hintText ? 'hint' : '', this.#errorShown ? 'error' : ''].filter(Boolean).join(' ');
  }

  get #errorShown(): string {
    return this._rangeError || (this.invalid && this.errorText ? this.errorText : '');
  }

  /** True when the control shows as invalid. */
  protected get isInvalid(): boolean {
    return this.invalid || !!this._rangeError;
  }

  /** The label (or a hidden one), the required marker, the info tooltip and the hint. */
  protected renderHead(): TemplateResult {
    const hidden = this.hideLabel;
    return html`<div class=${hidden ? 'head sr' : 'head'} part="head"><label class="label" part="label" id="label" for="control"
        ><slot name="label"></slot>${this.label}${this.required && !this.readonly ? html`<span class="required" aria-hidden="true">*</span>` : nothing}</label
      >${this.infoText
        ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" data-name="input-info" aria-label=${this.infoLabel}
            ><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25V11M8 5h.01"/></svg></button
            ><span>${this.infoText}</span></pf-tooltip>`
        : nothing}</div>
      ${this.hintText ? html`<span class="hint" part="hint" id="hint" data-name="input-hint">${this.hintText}</span>` : nothing}`;
  }

  /** The error below the field: the element's own range error, or `error-text` while `invalid`. */
  protected renderError(): TemplateResult | typeof nothing {
    const text = this.#errorShown;
    return text ? html`<span class="error" part="error" id="error" data-name="input-error" role=${this._rangeError ? 'alert' : nothing}>${text}</span>` : nothing;
  }

  /** The field box around the control, with trailing buttons and the `input-actions` slot. */
  protected renderField(control: TemplateResult, lead: unknown = nothing, trail: unknown = nothing): TemplateResult {
    return html`<div class="field" part="field" data-name="input-container" ?data-range-error=${!!this._rangeError}
      >${lead}${control}<span class="trail">${trail}<span class="actions"><slot name="input-actions"></slot></span></span></div>`;
  }

  protected abstract renderControl(): TemplateResult;

  protected override render() {
    return html`${this.renderHead()}${this.renderControl()}${this.renderError()}`;
  }
}

/** A cross (clear) icon. */
export const CLEAR_ICON = html`<svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>`;
