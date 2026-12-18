import { html, nothing } from 'lit';
import { PfChoiceGroupBase, type PfChoiceOption } from './choice-group-base';
import { PfCheckbox } from './pf-checkbox';
import './pf-checkbox';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { checkboxGroup } from './messages/checkbox-group';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...checkboxGroup };

/** Reads `value="a,b"` or `value='["a","b"]'`. */
const listConverter = {
  fromAttribute: (v: string | null): string[] => {
    if (!v) return [];
    if (v.trim().startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(v);
        if (Array.isArray(parsed)) return parsed.map(String);
      } catch {
        /* not JSON: read it as a list */
      }
    }
    return v.split(',').map((s) => s.trim()).filter(Boolean);
  },
  toAttribute: (v: string[]): string => v.join(','),
};

/**
 * @category Form Controls
 * @description A group of checkboxes for choosing several options, with one label, hint, info
 * tooltip and error. The options are the page's own `<pf-checkbox>` tags, or `options` as data. The
 * group owns which are checked (`value`, the checked options' values in order) and submits each under
 * `name`; `required` makes the group invalid while none is checked. A labelled `role="group"`.
 * @prop value - The checked values: a property (string[]), or an attribute `"a,b"` or `'["a","b"]'`.
 * @prop options - `{ value, label?, hintText?, checked?, disabled? }[]`; `checked` adds to or removes from `value`.
 * @prop layout - `column` (default), `row` (wrapping) or `grid` (`--pf-choice-columns`, 3).
 * @prop label, hideLabel, infoText, infoLabel, hintText, errorText, invalid, required, disabled, name - The group's label and state; `disabled` disables every box.
 * @slot - `<pf-checkbox>` tags, when `options` isn't set.
 * @slot label - Extra label content.
 * @event pf-change - The user checked or unchecked a box: `{ value }`, the checked values. Bubbles, composed. The boxes' own events stay inside.
 * @csspart head, label, info, hint, options, error
 */
export class PfCheckboxGroup extends PfChoiceGroupBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfChoiceGroupBase.properties,
    value: { converter: listConverter, reflect: false },
  };
  declare value: string[];

  static override styles = PfChoiceGroupBase.baseStyles;
  protected readonly optionTag = 'pf-checkbox';

  #initial: string[] | null = null;

  constructor() {
    super();
    this.value = [];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#initial === null) this.#initial = listConverter.fromAttribute(this.getAttribute('value'));
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('options') && this.options) {
      // Options' own `checked` adds to or removes from the value, as given.
      let next = [...(this.value ?? [])];
      for (const o of this.options) {
        if (o.checked === true && !next.includes(o.value)) next.push(o.value);
        if (o.checked === false) next = next.filter((v) => v !== o.value);
      }
      this.value = next;
    }
  }

  protected syncOptions(): void {
    const value = this.value ?? [];
    for (const box of this.optionElements as PfCheckbox[]) {
      box.checked = value.includes(box.value);
      box.groupDisabled = this.disabled;
    }
    const internals = this.internals;
    if (!internals) return;
    if (this.name && value.length) {
      const data = new FormData();
      for (const v of value) data.append(this.name, v);
      internals.setFormValue?.(data);
    } else internals.setFormValue?.(null);
    if (this.required && !value.length) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.chooseAtLeastOne, (this.optionElements[0] as HTMLElement | undefined) ?? undefined);
    else internals.setValidity?.({});
  }

  protected onOptionChange(option: HTMLElement & { value: string }, detail: { checked: boolean }): void {
    const value = this.value ?? [];
    // Keep the boxes' order, whatever order they were checked in.
    const order = this.optionElements.map((el) => (el as PfCheckbox).value);
    const next = detail.checked ? [...new Set([...value, option.value])] : value.filter((v) => v !== option.value);
    next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    this.value = next;
    this.emitChange({ value: next });
  }

  formResetCallback(): void {
    this.value = [...(this.#initial ?? [])];
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof FormData && this.name) this.value = state.getAll(this.name).map(String);
  }

  protected override render() {
    return html`<div class="group" role="group" aria-labelledby="label" aria-describedby=${this.describedBy || nothing}
      aria-invalid=${this.invalid ? 'true' : nothing}>${this.renderHead()}${this.renderChoices(
        (o: PfChoiceOption) => html`<pf-checkbox value=${o.value} label=${o.label ?? o.value} hint-text=${o.hintText ?? nothing} ?disabled=${!!o.disabled}></pf-checkbox>`,
      )}${this.renderError()}</div>`;
  }
}

if (!customElements.get('pf-checkbox-group')) customElements.define('pf-checkbox-group', PfCheckboxGroup);

declare global {
  interface HTMLElementTagNameMap {
    'pf-checkbox-group': PfCheckboxGroup;
  }
}
