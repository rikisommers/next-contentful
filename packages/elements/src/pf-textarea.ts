import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfInputBase } from './input-base';

/**
 * @category Form Controls
 * @description A multi-line text input, self-contained, on the same base as `pf-input`. It grows with
 * its text between `min-rows` and `max-rows` lines (1 and 10 by default), then scrolls; it can still
 * be resized by hand. Form-associated.
 * @prop value - The text.
 * @prop minRows, maxRows - The fewest and most lines shown before it scrolls (`min-rows`, `max-rows`).
 * @prop label, hideLabel, name, placeholder, autocomplete, minlength, maxlength, required, readonly, disabled, invalid, hintText, errorText, infoText - As on `pf-input`.
 * @slot label - As on `pf-input`.
 * @event pf-change - The text changed by the user: `{ value }`, on every edit. Bubbles, composed.
 * @csspart head, label, info, hint, field, input, error
 */
export class PfTextarea extends PfInputBase {
  static override properties = {
    ...PfInputBase.properties,
    minRows: { type: Number, attribute: 'min-rows' },
    maxRows: { type: Number, attribute: 'max-rows' },
    autocomplete: { type: String },
    minlength: { type: Number },
    maxlength: { type: Number },
  };
  declare minRows: number;
  declare maxRows: number;
  declare autocomplete: string | undefined;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;

  static override styles = [
    PfInputBase.baseStyles,
    css`
      .field { height: auto; min-height: 0; }
      .control {
        line-height: 1.4;
        min-height: calc(var(--_min-rows, 1) * 1.4em + 2 * var(--token-input-py, 0.375rem));
        max-height: calc(var(--_max-rows, 10) * 1.4em + 2 * var(--token-input-py, 0.375rem));
        overflow-y: auto;
        resize: vertical;
      }
    `,
  ];

  constructor() {
    super();
    this.minRows = 1;
    this.maxRows = 10;
  }

  /** Fits the height to the text, within the row limits (CSS clamps it). */
  #fit(): void {
    const control = this.control as HTMLTextAreaElement | null;
    if (!control) return;
    control.style.height = 'auto';
    control.style.height = `${control.scrollHeight + 2}px`;
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (changed.has('value') || changed.has('minRows') || changed.has('maxRows')) this.#fit();
  }

  #onInput = (event: Event): void => {
    event.stopPropagation();
    this.value = (event.target as HTMLTextAreaElement).value;
    this.#fit();
    this.emitChange({ value: this.value });
  };

  protected renderControl() {
    const min = Math.max(1, this.minRows || 1);
    const max = Math.max(min, this.maxRows || min);
    return html`<div class="field" part="field" data-name="input-container" style=${`--_min-rows:${min};--_max-rows:${max}`}
      ><textarea id="control" class="control" part="input" data-name="textarea" rows=${min} .value=${live(this.value ?? '')}
        name=${this.name ?? nothing} placeholder=${this.placeholder ?? nothing} autocomplete=${(this.autocomplete ?? nothing) as never}
        minlength=${this.minlength ?? nothing} maxlength=${this.maxlength ?? nothing}
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onInput} @change=${(e: Event) => e.stopPropagation()}></textarea></div>`;
  }
}

if (!customElements.get('pf-textarea')) customElements.define('pf-textarea', PfTextarea);

declare global {
  interface HTMLElementTagNameMap {
    'pf-textarea': PfTextarea;
  }
}
