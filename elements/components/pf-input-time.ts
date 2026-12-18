import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfInputBase } from './input-base';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { inputTime } from './messages/input-time';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...inputTime };

/** `H:MM`, `HH:MM` or `HH:MM:SS` as `HH:MM` or `HH:MM:SS` (seconds kept only when not zero, or when `seconds`); null when it isn't a time. */
export function normalizeTime(value: string | null | undefined, seconds = false): string | null {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec((value ?? '').trim());
  if (!m) return null;
  const [h, min, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  if (h > 23 || min > 59 || s > 59) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return seconds || s ? `${pad(h)}:${pad(min)}:${pad(s)}` : `${pad(h)}:${pad(min)}`;
}

/** Seconds since midnight, for comparing times. */
const secondsOf = (time: string): number => {
  const [h, m, s = '0'] = time.split(':');
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};

/**
 * @category Form Controls
 * @description A time input, self-contained, on the same base as `pf-input`: the browser's time field
 * in the library's field, with label, hint, info tooltip and error. The value is normalised to
 * `HH:MM` (or `HH:MM:SS` when `step` allows seconds). A time outside `min` and `max` shows a range
 * error once the field is left, and the form sees it as invalid. Form-associated.
 * @prop value - The time, `HH:MM` or `HH:MM:SS` ("" when empty).
 * @prop min, max - The earliest and latest times (`08:00`, `18:30`).
 * @prop step - The step in seconds: 60 (default) for minutes, 1 to allow seconds.
 * @prop label, hideLabel, name, required, readonly, disabled, invalid, hintText, errorText, infoText - As on `pf-input`.
 * @prop rangeErrorBefore, rangeErrorAfter - The range errors, with `{time}` for the limit, for translation.
 * @slot label, input-actions - As on `pf-input`.
 * @event pf-change - The user changed the time: `{ value }`, normalised, or null when cleared. Bubbles, composed.
 * @csspart head, label, info, hint, field, input, error
 */
export class PfInputTime extends PfInputBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfInputBase.properties,
    min: { type: String },
    max: { type: String },
    step: { type: Number },
    rangeErrorBefore: { type: String, attribute: 'range-error-before' },
    rangeErrorAfter: { type: String, attribute: 'range-error-after' },
  };
  declare min: string | undefined;
  declare max: string | undefined;
  declare step: number | undefined;
  declare rangeErrorBefore: string | undefined;
  declare rangeErrorAfter: string | undefined;

  static override styles = [PfInputBase.baseStyles, css`.control { color-scheme: light dark; font-variant-numeric: tabular-nums; }`];

  constructor() {
    super();
  }

  get #seconds(): boolean {
    return this.step !== undefined && this.step % 60 !== 0;
  }

  #rangeError(): string {
    const value = normalizeTime(this.value);
    if (!value) return '';
    const min = normalizeTime(this.min);
    const max = normalizeTime(this.max);
    if (min && secondsOf(value) < secondsOf(min)) return (this.rangeErrorBefore ?? this.#i18n.t.timeAtOrAfter).replace('{time}', min);
    if (max && secondsOf(value) > secondsOf(max)) return (this.rangeErrorAfter ?? this.#i18n.t.timeAtOrBefore).replace('{time}', max);
    return '';
  }

  #onInput = (event: Event): void => {
    event.stopPropagation();
    const raw = (event.target as HTMLInputElement).value;
    const normalized = normalizeTime(raw, this.#seconds);
    this.value = normalized ?? raw;
    if (this._rangeError) this._rangeError = this.#rangeError();
    this.emitChange({ value: normalized });
  };

  #onBlur = (): void => {
    this._rangeError = this.#rangeError();
  };

  protected renderControl() {
    return this.renderField(
      html`<input id="control" class="control" part="input" data-name="input" type="time" .value=${live(this.value ?? '')}
        name=${this.name ?? nothing} min=${this.min ?? nothing} max=${this.max ?? nothing} step=${this.step ?? nothing}
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onInput} @change=${(e: Event) => e.stopPropagation()} @blur=${this.#onBlur} />`,
    );
  }
}

if (!customElements.get('pf-input-time')) customElements.define('pf-input-time', PfInputTime);

declare global {
  interface HTMLElementTagNameMap {
    'pf-input-time': PfInputTime;
  }
}
