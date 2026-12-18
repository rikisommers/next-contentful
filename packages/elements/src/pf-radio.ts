import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { choiceStyles } from './choice';

/**
 * @category Form Controls
 * @description One option of a `pf-radio-group`, with a label and a hint, around the browser's own
 * radio. The group owns the choice: it checks the radio whose `value` is its value, moves between
 * radios with the arrow keys, and submits for them. Not meant to be used outside a group.
 * @prop label - The label; the tag's content is added before it.
 * @prop hideLabel - The label for screen readers only (`hide-label`), as in a table cell.
 * @prop hintText - A line under the label (`hint-text`).
 * @prop value - What the group's value becomes when this one is chosen.
 * @prop checked - Chosen (set by the group).
 * @prop disabled - Can't be chosen; arrow keys skip it.
 * @prop readonly - Shows its state but can't be chosen.
 * @slot - Label content, before `label`.
 * @event pf-change - The user chose it: `{ value, checked: true }`. Bubbles, composed; the group stops it and fires its own.
 * @csspart choice, control, label, hint
 */
export class PfRadio extends PfComponent {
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
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    groupDisabled: { attribute: false },
    groupReadonly: { attribute: false },
    focusable: { attribute: false },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare hintText: string | undefined;
  declare value: string;
  declare checked: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  /** Set by the group: disabled or read-only with it. */
  declare groupDisabled: boolean;
  declare groupReadonly: boolean;
  /** Set by the group: the one radio Tab stops on. */
  declare focusable: boolean;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.readonly = false;
    this.groupDisabled = false;
    this.groupReadonly = false;
    this.focusable = true;
  }

  /** Can't be chosen or reached with the arrow keys. */
  get isDisabled(): boolean {
    return this.disabled || this.groupDisabled;
  }

  get isReadonly(): boolean {
    return this.readonly || this.groupReadonly;
  }

  override focus(options?: FocusOptions): void {
    this.renderRoot?.querySelector('input')?.focus(options);
  }

  #onClick = (event: Event): void => {
    if (this.isReadonly) event.preventDefault();
  };

  #onChange = (event: Event): void => {
    event.stopPropagation();
    if (this.isReadonly) return;
    this.checked = true;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value, checked: true }, bubbles: true, composed: true }));
  };

  protected override render() {
    const disabled = this.isDisabled;
    return html`<label class="choice" part="choice" data-name="radio" ?data-disabled=${disabled} ?data-readonly=${this.isReadonly}
      ><input class="control" part="control" type="radio" .checked=${live(this.checked)} ?disabled=${disabled}
        tabindex=${this.focusable ? '0' : '-1'} aria-readonly=${this.isReadonly ? 'true' : nothing}
        aria-describedby=${this.hintText ? 'hint' : nothing} @click=${this.#onClick} @change=${this.#onChange} @input=${(e: Event) => e.stopPropagation()}
      /><span class="text"><span class="label" part="label"><slot></slot>${this.label}</span>${this.hintText
        ? html`<span class="hint" part="hint" id="hint" data-name="radio-hint">${this.hintText}</span>`
        : nothing}</span></label>`;
  }
}

if (!customElements.get('pf-radio')) customElements.define('pf-radio', PfRadio);

declare global {
  interface HTMLElementTagNameMap {
    'pf-radio': PfRadio;
  }
}
