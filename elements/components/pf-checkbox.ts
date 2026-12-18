import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { choiceStyles } from './choice';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { checkbox } from './messages/checkbox';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...checkbox };

/**
 * @category Form Controls
 * @description A checkbox with a label and a hint, self-contained around the browser's own checkbox.
 * On its own it is form-associated (it submits `value` under `name` while checked, and `required`
 * makes an unchecked box invalid). In a `pf-checkbox-group` the group owns its state and submits for it.
 * @prop label - The label; the tag's content is added before it (links, emphasis).
 * @prop hideLabel - The label for screen readers only (`hide-label`), as in a table cell.
 * @prop hintText - A line under the label (`hint-text`).
 * @prop value - What it submits and what a group lists when it's checked ("on" by default).
 * @prop checked - Checked. `indeterminate` shows the mixed state (cleared when the user clicks).
 * @prop disabled, required, name - As on a native checkbox.
 * @slot - Label content, before `label`.
 * @event pf-change - The user checked or unchecked it: `{ checked, value }`. Bubbles, composed.
 * @csspart choice, control, label, hint
 */
export class PfCheckbox extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };
  static override styles = choiceStyles;

  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'checked';
  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    hintText: { type: String, attribute: 'hint-text' },
    value: { type: String, reflect: true },
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    groupDisabled: { attribute: false },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare hintText: string | undefined;
  declare value: string;
  declare checked: boolean;
  declare indeterminate: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string | undefined;
  /** Set by a group: disabled with it, without touching the box's own `disabled`. */
  declare groupDisabled: boolean;

  #internals: ElementInternals | undefined;
  #initial: boolean | null = null;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.value = 'on';
    this.checked = false;
    this.indeterminate = false;
    this.disabled = false;
    this.required = false;
    this.groupDisabled = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#initial === null) this.#initial = this.hasAttribute('checked');
  }

  get #control(): HTMLInputElement | null {
    return this.renderRoot?.querySelector('input') ?? null;
  }

  get #isDisabled(): boolean {
    return this.disabled || this.groupDisabled;
  }

  override focus(options?: FocusOptions): void {
    this.#control?.focus(options);
  }

  protected override updated(): void {
    const internals = this.#internals;
    if (!internals) return;
    internals.setFormValue?.(this.checked ? this.value : null);
    if (this.required && !this.checked) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.checkToContinue, this.#control ?? undefined);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    this.checked = this.#initial ?? false;
    this.indeterminate = false;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state != null;
  }

  #onChange = (event: Event): void => {
    event.stopPropagation();
    this.checked = (event.target as HTMLInputElement).checked;
    this.indeterminate = false;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { checked: this.checked, value: this.value }, bubbles: true, composed: true }));
  };

  protected override render() {
    const disabled = this.#isDisabled;
    return html`<label class="choice" part="choice" data-name="checkbox" ?data-disabled=${disabled}
      ><input class="control" part="control" type="checkbox" .checked=${live(this.checked)} .indeterminate=${this.indeterminate}
        ?disabled=${disabled} aria-required=${this.required ? 'true' : nothing} aria-describedby=${this.hintText ? 'hint' : nothing}
        @change=${this.#onChange} @input=${(e: Event) => e.stopPropagation()}
      /><span class="text"><span class="label" part="label"><slot></slot>${this.label}</span>${this.hintText
        ? html`<span class="hint" part="hint" id="hint" data-name="checkbox-hint">${this.hintText}</span>`
        : nothing}</span></label>`;
  }
}

if (!customElements.get('pf-checkbox')) customElements.define('pf-checkbox', PfCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'pf-checkbox': PfCheckbox;
  }
}
