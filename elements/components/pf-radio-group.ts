import { html, nothing } from 'lit';
import { PfChoiceGroupBase, type PfChoiceOption } from './choice-group-base';
import { PfRadio } from './pf-radio';
import './pf-radio';

import { LocaleController } from './i18n';
import { common } from './messages/common';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common };

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * @category Form Controls
 * @description A group of radios for choosing one option, with one label, hint, info tooltip and
 * error. The options are the page's own `<pf-radio>` tags, or `options` as data. The group owns the
 * choice (`value`) and submits it under `name`; `required` makes it invalid until one is chosen.
 * Keyboard as a native radio group: Tab stops on the chosen radio (or the first), arrows move to the
 * next one that isn't disabled and choose it (read-only: they only move). A labelled `role="radiogroup"`.
 * @prop value - The chosen option's value ("" when none).
 * @prop options - `{ value, label?, hintText?, disabled?, readonly? }[]`.
 * @prop layout - `column` (default), `row` or `grid`.
 * @prop readonly - Shows the choice; it can't be changed.
 * @prop label, hideLabel, infoText, infoLabel, hintText, errorText, invalid, required, disabled, name - As on `pf-checkbox-group`.
 * @slot - `<pf-radio>` tags, when `options` isn't set.
 * @slot label - Extra label content.
 * @event pf-change - The user chose another option: `{ value }`. Bubbles, composed. The radios' own events stay inside.
 * @csspart head, label, info, hint, options, error
 */
export class PfRadioGroup extends PfChoiceGroupBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfChoiceGroupBase.properties,
    value: { type: String },
    readonly: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare readonly: boolean;

  static override styles = PfChoiceGroupBase.baseStyles;
  protected readonly optionTag = 'pf-radio';

  #initial: string | null = null;

  constructor() {
    super();
    this.value = '';
    this.readonly = false;
    this.addEventListener('keydown', this.#onKeyDown);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#initial === null) this.#initial = this.getAttribute('value') ?? '';
  }

  get #radios(): PfRadio[] {
    return this.optionElements as PfRadio[];
  }

  protected syncOptions(): void {
    const radios = this.#radios;
    const chosen = radios.find((r) => r.value === this.value && !r.isDisabled);
    const first = chosen ?? radios.find((r) => !r.isDisabled && !r.disabled && !this.disabled);
    for (const radio of radios) {
      radio.checked = radio.value === this.value && this.value !== '';
      radio.groupDisabled = this.disabled;
      radio.groupReadonly = this.readonly;
      radio.focusable = radio === first;
    }
    const internals = this.internals;
    if (!internals) return;
    internals.setFormValue?.(this.value || null);
    if (this.required && !this.value) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.chooseOption, radios[0] ?? undefined);
    else internals.setValidity?.({});
  }

  protected onOptionChange(option: HTMLElement & { value: string }): void {
    if (this.disabled || this.readonly || option.value === this.value) return;
    this.value = option.value;
    this.emitChange({ value: this.value });
  }

  #onKeyDown = (event: KeyboardEvent): void => {
    const step = STEP[event.key];
    if (!step) return;
    const radios = this.#radios;
    const current = radios.findIndex((r) => r.matches(':focus-within'));
    if (current === -1) return;
    event.preventDefault();
    for (let i = 1; i < radios.length; i++) {
      const next = radios[(current + step * i + radios.length * i) % radios.length];
      if (next.isDisabled) continue;
      next.focus();
      if (!this.readonly && !next.isReadonly) this.onOptionChange(next);
      break;
    }
  };

  formResetCallback(): void {
    this.value = this.#initial ?? '';
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  protected override render() {
    return html`<div class="group" role="radiogroup" aria-labelledby="label" aria-describedby=${this.describedBy || nothing}
      aria-required=${this.required ? 'true' : nothing} aria-readonly=${this.readonly ? 'true' : nothing}
      aria-invalid=${this.invalid ? 'true' : nothing}>${this.renderHead()}${this.renderChoices(
        (o: PfChoiceOption) => html`<pf-radio value=${o.value} label=${o.label ?? o.value} hint-text=${o.hintText ?? nothing}
          ?disabled=${!!o.disabled} ?readonly=${!!o.readonly}></pf-radio>`,
      )}${this.renderError()}</div>`;
  }
}

if (!customElements.get('pf-radio-group')) customElements.define('pf-radio-group', PfRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    'pf-radio-group': PfRadioGroup;
  }
}
