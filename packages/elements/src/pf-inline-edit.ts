import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { inlineEdit } from './messages/inline-edit';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...inlineEdit };

/** A validator's answer: `true` (or nothing) when valid, else `false` or the message to show. */
export type InlineEditValidator = (value: string) => boolean | string | void;

/**
 * @category Form Controls
 * @description Text edited in place, self-contained: the text (the tag's content, in the server
 * HTML) with an Edit button; editing swaps in a text field. Enter or leaving the field saves, Esc
 * cancels. Saving fires a cancelable `pf-change`; if the page doesn't cancel it, the element shows
 * the new value. In a `pf-table` cell the table shows a copy of the cell, so update the source cell
 * (or the row) on `pf-change`: the table reads it again.
 * @slot - The text, shown until a value is set.
 * @prop value - The value (default: the text). Set when saved.
 * @prop label - What the value is ("Name for Atlas"): names the field and the Edit button.
 * @prop readonly - Shows the text only.
 * @prop required - An empty value isn't saved.
 * @prop maxlength - The most characters (`maxlength`).
 * @prop placeholder - The field's placeholder.
 * @prop editLabel - The Edit button's verb (`edit-label`, "Edit"): its name is "<verb> <label>".
 * @prop validator - A function `(value) => true | false | message`, run before saving.
 * @event pf-change - `{ value, previous }`. Bubbles and is cancelable: cancel it to refuse the value.
 * @csspart text, edit, input, error
 */
export class PfInlineEdit extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'value';
  static override properties = {
    value: { type: String },
    label: { type: String },
    readonly: { type: Boolean, reflect: true },
    required: { type: Boolean },
    maxlength: { type: Number },
    placeholder: { type: String },
    editLabel: { type: String, attribute: 'edit-label' },
    validator: { attribute: false },
    _editing: { state: true },
    _draft: { state: true },
    _error: { state: true },
    _announcement: { state: true },
  };
  declare value: string | undefined;
  declare label: string;
  declare readonly: boolean;
  declare required: boolean;
  declare maxlength: number | undefined;
  declare placeholder: string | undefined;
  declare editLabel: string | undefined;
  declare validator: InlineEditValidator | undefined;
  declare _editing: boolean;
  declare _draft: string;
  declare _error: string;
  declare _announcement: string;

  static override styles = css`
    :host { display: inline-block; max-width: 100%; vertical-align: middle; }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    .view { align-items: center; display: inline-flex; gap: 0.25rem; max-width: 100%; }
    .text { overflow-wrap: anywhere; }
    .edit {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      flex: none;
      height: 1.5rem;
      justify-content: center;
      opacity: 0.55;
      padding: 0;
      width: 1.5rem;
    }
    .edit:hover, .edit:focus-visible { background: color-mix(in srgb, currentColor 10%, transparent); opacity: 1; }
    .edit svg { height: 0.875rem; width: 0.875rem; }
    input {
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, var(--body-background-color, transparent)));
      border: 1px solid var(--accent-pri, currentColor);
      border-radius: 0.25rem;
      box-sizing: border-box;
      color: inherit;
      font: inherit;
      margin: -0.1875rem 0;
      max-width: 100%;
      padding: 0.125rem 0.375rem;
      width: var(--pf-inline-edit-width, 12rem);
    }
    input[aria-invalid='true'] { border-color: var(--pf-inline-edit-error, #c62828); }
    .error { color: var(--pf-inline-edit-error, #c62828); display: block; font-size: 0.75rem; margin-top: 0.25rem; }
    :is(.edit, input):focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 1px; }
  `;

  constructor() {
    super();
    this.label = '';
    this.readonly = false;
    this.required = false;
    this._editing = false;
    this._draft = '';
    this._error = '';
    this._announcement = '';
  }

  /** The value shown: set, or the text written in the tag. */
  get #current(): string {
    return this.value ?? (this.textContent ?? '').trim();
  }

  /** Starts editing (unless read-only), with the field focused and its text selected. */
  async edit(): Promise<void> {
    if (this.readonly || this._editing) return;
    this._draft = this.#current;
    this._error = '';
    this._editing = true;
    await this.updateComplete;
    const input = this.renderRoot.querySelector('input');
    input?.focus();
    input?.select();
  }

  /** Stops editing without saving. */
  async cancel(): Promise<void> {
    if (!this._editing) return;
    this._editing = false;
    this._error = '';
    await this.#refocus();
  }

  async #refocus(): Promise<void> {
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>('.edit')?.focus();
  }

  /** The message for a value that can't be saved, or '' when it can. */
  #problem(value: string): string {
    if (this.required && !value.trim()) return this.#i18n.t.enterValue;
    const answer = this.validator?.(value);
    if (answer === false) return this.#i18n.t.notValid;
    if (typeof answer === 'string' && answer) return answer;
    return '';
  }

  /** Saves the draft: returns false (and keeps editing) when it isn't valid. `refocus`: back to the Edit button. */
  async #save(refocus = true): Promise<boolean> {
    const value = this._draft;
    const previous = this.#current;
    if (value === previous) {
      this._editing = false;
      if (refocus) await this.#refocus();
      return true;
    }
    const problem = this.#problem(value);
    if (problem) {
      this._error = problem;
      return false;
    }
    const event = new CustomEvent('pf-change', { detail: { value, previous }, bubbles: true, cancelable: true });
    const accepted = this.dispatchEvent(event);
    if (accepted) this.value = value;
    this._announcement = accepted ? this.#i18n.t.saved : this.#i18n.t.notSaved;
    this._editing = false;
    this._error = '';
    if (refocus) await this.#refocus();
    return accepted;
  }

  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void this.#save();
    } else if (event.key === 'Escape') {
      // Esc here belongs to the field: it shouldn't also close a dialog the field sits in.
      event.preventDefault();
      event.stopPropagation();
      void this.cancel();
    }
  };

  /** Leaving the field saves a valid value and drops an invalid one. */
  #onBlur = async (): Promise<void> => {
    if (!this._editing) return;
    const value = this._draft;
    if (value !== this.#current && this.#problem(value)) {
      this._editing = false;
      this._error = '';
      return;
    }
    // Focus has gone somewhere else (Tab, a click): it stays there.
    await this.#save(false);
  };

  protected override render() {
    const name = this.label || this.#current;
    const status = html`<span class="sr" role="status">${this._announcement}</span>`;
    if (this._editing) {
      return html`<input part="input" aria-label=${this.label || this.#i18n.t.value} .value=${live(this._draft)}
          maxlength=${this.maxlength ?? nothing} placeholder=${this.placeholder ?? nothing} ?required=${this.required}
          aria-invalid=${this._error ? 'true' : 'false'} aria-describedby=${this._error ? 'error' : nothing}
          @input=${(e: Event) => { e.stopPropagation(); this._draft = (e.target as HTMLInputElement).value; this._error = ''; }}
          @change=${(e: Event) => e.stopPropagation()}
          @keydown=${this.#onKey} @blur=${this.#onBlur} />
        ${this._error ? html`<span id="error" class="error" part="error">${this._error}</span>` : nothing}${status}`;
    }
    return html`<span class="view">
        <span class="text" part="text">${this.value !== undefined ? this.value : html`<slot></slot>`}</span>
        ${this.readonly
          ? nothing
          : html`<button type="button" class="edit" part="edit" aria-label=${`${(this.editLabel ?? this.#i18n.t.edit)} ${name}`.trim()} @click=${() => this.edit()}>
              <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 2.5l3 3L6 13H3v-3l7.5-7.5z"/></svg></button>`}
      </span>${status}`;
  }
}

if (!customElements.get('pf-inline-edit')) customElements.define('pf-inline-edit', PfInlineEdit);

declare global {
  interface HTMLElementTagNameMap {
    'pf-inline-edit': PfInlineEdit;
  }
}
