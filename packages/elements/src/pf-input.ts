import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { CLEAR_ICON, PfInputBase } from './input-base';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { input } from './messages/input';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...input };

/** The text-like types `pf-input` takes. Numbers, dates, times and long text have their own elements. */
export type PfInputType = 'text' | 'email' | 'password' | 'url' | 'tel';
const TYPES: readonly PfInputType[] = ['text', 'email', 'password', 'url', 'tel'];

/**
 * @category Form Controls
 * @description A text input, self-contained: label, hint, info tooltip, error and the field in shadow
 * DOM, with the browser's own input inside, so typing, autofill and validation are native. Numbers,
 * dates, times and long text have their own elements (`pf-input-number`, `pf-input-date`,
 * `pf-input-time`, `pf-textarea`) on the same base. Form-associated: it submits under `name`,
 * reports `required`, `type="email"`, `pattern` and length errors to the form, and resets with it.
 * @prop type - `text` (default), `email`, `password`, `url` or `tel`.
 * @prop value - The text. Setting it doesn't fire `pf-change`.
 * @prop label - The label above the field; `hide-label` keeps it for screen readers only.
 * @prop placeholder, autocomplete, name, minlength, maxlength, pattern - As on a native input.
 * @prop required - A required marker on the label; an empty field is invalid.
 * @prop readonly - Shows the value; it can be focused and copied but not changed.
 * @prop disabled - No interaction; left out of the form.
 * @prop invalid - Shows the field as invalid, with `error-text` below it. The page owns it.
 * @prop hintText, errorText, infoText - Help under the label, an error under the field, a tooltip by the label (`hint-text`, `error-text`, `info-text`).
 * @prop clearable - A button that empties the field (`clear-label` names it).
 * @slot label - Extra label content, before the label text.
 * @slot input-actions - Buttons or icons at the end of the field.
 * @event pf-change - The text changed by the user: `{ value }`, on every edit. Bubbles, composed.
 * @csspart head, label, info, hint, field, input, clear, error
 * @cssprop --pf-field-bg - The field's fill.
 */
export class PfInput extends PfInputBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfInputBase.properties,
    type: { type: String, reflect: true },
    autocomplete: { type: String },
    minlength: { type: Number },
    maxlength: { type: Number },
    pattern: { type: String },
    clearable: { type: Boolean },
    clearLabel: { type: String, attribute: 'clear-label' },
  };
  declare type: PfInputType;
  declare autocomplete: string | undefined;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;
  declare pattern: string | undefined;
  declare clearable: boolean;
  declare clearLabel: string | undefined;

  static override styles = [PfInputBase.baseStyles, css``];

  constructor() {
    super();
    this.type = 'text';
    this.clearable = false;
  }

  #onInput = (event: Event): void => {
    event.stopPropagation();
    this.value = (event.target as HTMLInputElement).value;
    this.emitChange({ value: this.value });
  };

  #clear = (): void => {
    this.value = '';
    this.emitChange({ value: '' });
    this.control?.focus();
  };

  protected renderControl() {
    const type = TYPES.includes(this.type) ? this.type : 'text';
    const canClear = this.clearable && this.value !== '' && !this.readonly && !this.disabled;
    return this.renderField(
      html`<input id="control" class="control" part="input" data-name="input" type=${type} .value=${live(this.value)}
        name=${this.name ?? nothing} placeholder=${this.placeholder ?? nothing} autocomplete=${(this.autocomplete ?? nothing) as never}
        minlength=${this.minlength ?? nothing} maxlength=${this.maxlength ?? nothing} pattern=${this.pattern ?? nothing}
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onInput} @change=${(e: Event) => e.stopPropagation()} />`,
      nothing,
      canClear
        ? html`<button type="button" class="icon-button" part="clear" data-name="input-clear" aria-label=${(this.clearLabel ?? this.#i18n.t.clear)} @click=${this.#clear}>${CLEAR_ICON}</button>`
        : nothing,
    );
  }
}

if (!customElements.get('pf-input')) customElements.define('pf-input', PfInput);

declare global {
  interface HTMLElementTagNameMap {
    'pf-input': PfInput;
  }
}
