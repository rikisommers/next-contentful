import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfInputBase } from './input-base';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { inputDate } from './messages/input-date';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...inputDate };

/** A `YYYY-MM-DD` date as a local Date (midnight); null when it isn't one. */
export function parseIsoDate(value: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.getMonth() === Number(m[2]) - 1 ? date : null;
}

/** A Date as `YYYY-MM-DD` in local time. */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * @category Form Controls
 * @description A date input, self-contained, on the same base as `pf-input`: the browser's date field
 * and picker in the library's field, with label, hint, info tooltip and error. A date typed outside
 * `min` and `max` shows a range error once the field is left (the picker already greys those days
 * out), and the form sees it as invalid. Form-associated: it submits `YYYY-MM-DD`.
 * @prop value - The date as `YYYY-MM-DD` ("" when empty). `valueAsDate` reads and sets it as a Date (local midnight).
 * @prop min, max - The earliest and latest dates, `YYYY-MM-DD`; `minDate` and `maxDate` take Dates.
 * @prop label, hideLabel, name, required, readonly, disabled, invalid, hintText, errorText, infoText - As on `pf-input`. `invalid` is the page's; the range error is the element's own.
 * @prop rangeErrorBefore, rangeErrorAfter - The range errors, with `{date}` for the limit (`range-error-before`, `range-error-after`), for translation.
 * @slot label, input-actions - As on `pf-input`.
 * @event pf-change - The user chose or typed a date: `{ value, date }` (`value` "" and `date` null when cleared). Bubbles, composed.
 * @csspart head, label, info, hint, field, input, error
 */
export class PfInputDate extends PfInputBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfInputBase.properties,
    min: { type: String },
    max: { type: String },
    rangeErrorBefore: { type: String, attribute: 'range-error-before' },
    rangeErrorAfter: { type: String, attribute: 'range-error-after' },
  };
  declare min: string | undefined;
  declare max: string | undefined;
  declare rangeErrorBefore: string | undefined;
  declare rangeErrorAfter: string | undefined;

  static override styles = [PfInputBase.baseStyles, css`.control { color-scheme: light dark; font-variant-numeric: tabular-nums; }`];

  constructor() {
    super();
  }

  get valueAsDate(): Date | null {
    return parseIsoDate(this.value);
  }
  set valueAsDate(date: Date | null) {
    this.value = date ? toIsoDate(date) : '';
  }

  get minDate(): Date | null {
    return parseIsoDate(this.min);
  }
  set minDate(date: Date | null) {
    this.min = date ? toIsoDate(date) : undefined;
  }

  get maxDate(): Date | null {
    return parseIsoDate(this.max);
  }
  set maxDate(date: Date | null) {
    this.max = date ? toIsoDate(date) : undefined;
  }

  #format(iso: string): string {
    const date = parseIsoDate(iso);
    return date ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date) : iso;
  }

  /** The range error for the current value, or "". ISO dates compare as text. */
  #rangeError(): string {
    if (!this.value) return '';
    if (this.min && this.value < this.min) return (this.rangeErrorBefore ?? this.#i18n.t.dateOnOrAfter).replace('{date}', this.#format(this.min));
    if (this.max && this.value > this.max) return (this.rangeErrorAfter ?? this.#i18n.t.dateOnOrBefore).replace('{date}', this.#format(this.max));
    return '';
  }

  #onInput = (event: Event): void => {
    event.stopPropagation();
    this.value = (event.target as HTMLInputElement).value;
    // Fixed as soon as it's back in range; shown only once the field is left.
    if (this._rangeError) this._rangeError = this.#rangeError();
    this.emitChange({ value: this.value, date: this.valueAsDate });
  };

  #onBlur = (): void => {
    this._rangeError = this.#rangeError();
  };

  protected renderControl() {
    return this.renderField(
      html`<input id="control" class="control" part="input" data-name="input" type="date" .value=${live(this.value ?? '')}
        name=${this.name ?? nothing} min=${this.min ?? nothing} max=${this.max ?? nothing}
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onInput} @change=${(e: Event) => e.stopPropagation()} @blur=${this.#onBlur} />`,
    );
  }
}

if (!customElements.get('pf-input-date')) customElements.define('pf-input-date', PfInputDate);

declare global {
  interface HTMLElementTagNameMap {
    'pf-input-date': PfInputDate;
  }
}
