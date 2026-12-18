import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { fieldHeadStyles, renderInfo } from './field-head';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { promptInput } from './messages/prompt-input';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...promptInput };

const SEND = 'M3.5 10h11M10 4.5l5.5 5.5-5.5 5.5';
const STOP = 'M6 6h8v8H6z';

/**
 * @category Prompt
 * @description The message box of a conversation with an assistant: a text area that grows
 * with its text up to `max-height`, and a send button that becomes a stop button while an
 * answer is coming (`in-progress`). Enter sends; Shift+Enter starts a new line. Over
 * `max-length` the box is marked invalid, says so and won't send.
 * @slot label - The label, instead of the `label` attribute.
 * @slot actions-start - Buttons at the start of the row under the text (attach, tools).
 * @slot actions-end - Buttons before the send button.
 * @slot footer - Content under the box (a disclaimer).
 * @prop label - The visible label.
 * @prop accessible-label - The text area's name when there's no visible label (default: the placeholder).
 * @prop hint-text, info-text - A hint under the label, and an info button's tooltip beside it.
 * @prop error-text - The message when the text is too long (default "The message is too long").
 * @prop placeholder - Default "Enter your message...".
 * @prop max-height - The tallest the text area grows, in pixels (default 240).
 * @prop max-length - The longest message (default 2000; 0 for no limit).
 * @prop in-progress - An answer is coming: the button stops it.
 * @prop value - The text.
 * @prop disabled
 * @event pf-change - The text changed: `{ value }`.
 * @event pf-submit - A message was sent: `{ value }` (trimmed). The box empties and keeps focus; cancelable (cancel it to keep the text).
 * @event pf-stop - The stop button was pressed (or Enter while `in-progress`).
 * @cssprop --pf-prompt-input-bg - The box's background.
 * @csspart box, textarea, send, error
 */
export class PfPromptInput extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };
  static override properties = {
    label: {},
    accessibleLabel: { attribute: 'accessible-label' },
    hintText: { attribute: 'hint-text' },
    infoText: { attribute: 'info-text' },
    errorText: { attribute: 'error-text' },
    placeholder: {},
    maxHeight: { type: Number, attribute: 'max-height' },
    maxLength: { type: Number, attribute: 'max-length' },
    inProgress: { type: Boolean, reflect: true, attribute: 'in-progress' },
    value: {},
    disabled: { type: Boolean, reflect: true },
    _labelled: { state: true },
  };
  declare label: string | undefined;
  declare accessibleLabel: string | undefined;
  declare hintText: string | undefined;
  declare infoText: string | undefined;
  declare errorText: string | undefined;
  declare placeholder: string;
  declare maxHeight: number;
  declare maxLength: number;
  declare inProgress: boolean;
  declare value: string;
  declare disabled: boolean;
  /** Something is in the label slot. */
  declare _labelled: boolean;

  static override styles = [
    fieldHeadStyles,
    css`
      :host([disabled]) .box { pointer-events: none; }
      .box { background: var(--pf-prompt-input-bg, var(--token-input-background, var(--body-background-color, transparent))); border: 1px solid var(--token-input-border, color-mix(in srgb, currentColor 25%, transparent)); border-radius: 0.5rem; display: flex; flex-direction: column; gap: 0.5rem; padding: 0.5rem; transition: border-color 150ms, box-shadow 150ms; }
      .box:focus-within { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 25%, transparent); }
      .box.invalid { border-color: var(--token-text-error, var(--pf-error-color, #b91c1c)); }
      .box.invalid:focus-within { box-shadow: 0 0 0 3px color-mix(in srgb, var(--token-text-error, var(--pf-error-color, #b91c1c)) 25%, transparent); }
      textarea { background: none; border: 0; box-sizing: border-box; color: inherit; font: inherit; font-size: 0.9375rem; line-height: 1.5; min-height: 2.75rem; outline: none; overflow: auto; padding: 0.25rem; resize: none; width: 100%; }
      .row { align-items: center; display: flex; gap: 0.25rem; justify-content: space-between; }
      .side { align-items: center; display: flex; gap: 0.25rem; }
      .send { align-items: center; background: var(--token-state-active-accent, var(--accent-pri, #111)); border: 0; border-radius: 0.5rem; color: var(--token-color-brand-primary-foreground, var(--text-on-accent, #fff)); cursor: pointer; display: inline-flex; height: 2rem; justify-content: center; padding: 0; width: 2rem; }
      .send:disabled { cursor: default; opacity: 0.4; }
      .send:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
      .send svg { height: 1.125rem; width: 1.125rem; }
      .head:not(.filled) { display: none; }
    `,
  ]; constructor() { super(); this.placeholder = 'Enter your message...'; this.maxHeight = 240; this.maxLength = 2000; this.inProgress = false; this.value = ''; this.disabled = false; this._labelled = false; }

  get #area(): HTMLTextAreaElement | null { return this.renderRoot.querySelector('textarea'); }

  /** The text is longer than `max-length`. */
  get invalid(): boolean { return this.maxLength > 0 && (this.value ?? '').length > this.maxLength; }

  get #canSend(): boolean { return !this.disabled && !this.invalid && (this.inProgress || !!this.value?.trim()); }

  protected override updated(changed: PropertyValues<this>): void { if (changed.has('value') || changed.has('maxHeight')) this.#resize(); }

  /** Grows the text area to its text, between one line and `max-height`. */
  #resize(): void { const area = this.#area; if (!area) return; area.style.height = 'auto'; area.style.height = `${Math.max(44, Math.min(area.scrollHeight, this.maxHeight))}px`;
  }

  #input = (event: Event): void => {
    event.stopPropagation();
    this.value = (event.target as HTMLTextAreaElement).value;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  };

  #keydown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.send();
    }
  };

  /** Sends the text (or stops, while `in-progress`), as the button does. */
  send(): void {
    if (this.disabled) return;
    if (this.inProgress) {
      this.dispatchEvent(new CustomEvent('pf-stop', { bubbles: true, composed: true }));
      return;
    }
    const value = this.value?.trim();
    if (!value || this.invalid) return;
    const sent = this.dispatchEvent(new CustomEvent('pf-submit', { detail: { value }, bubbles: true, composed: true, cancelable: true }));
    if (!sent) return;
    this.value = '';
    this.updateComplete.then(() => this.#area?.focus());
  }

  #labelChange = (event: Event): void => {
    this._labelled = (event.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  };

  protected override render() {
    const invalid = this.invalid;
    const named = !!this.label || this._labelled;
    const describedBy = [this.hintText ? 'hint' : '', invalid ? 'error' : ''].filter(Boolean).join(' ');
    return html`
      <div class="head ${named || this.infoText ? 'filled' : ''}">
        <label class="label" for="field" id="label" data-name="prompt-input-label"><slot name="label" @slotchange=${this.#labelChange}>${this.label ?? ''}</slot></label>
        ${renderInfo(this.infoText, this.label ? format(this.#i18n.t.aboutLabel, { label: this.label }) : this.#i18n.t.moreInfo)}
      </div>
      ${this.hintText ? html`<span class="hint" id="hint" data-name="prompt-input-hint">${this.hintText}</span>` : nothing}
      <div class="box ${invalid ? 'invalid' : ''}" part="box">
        <textarea id="field" part="textarea" data-name="prompt-input" rows="1"
          style="max-height:${this.maxHeight}px"
          .value=${this.value ?? ''}
          placeholder=${this.placeholder}
          aria-label=${named ? nothing : this.accessibleLabel || this.placeholder}
          aria-invalid=${invalid ? 'true' : nothing}
          aria-describedby=${describedBy || nothing}
          ?disabled=${this.disabled}
          @input=${this.#input}
          @keydown=${this.#keydown}></textarea>
        <div class="row">
          <div class="side"><slot name="actions-start"></slot></div>
          <div class="side">
            <slot name="actions-end"></slot>
            <button type="button" class="send" part="send" data-name="prompt-send-button" ?disabled=${!this.#canSend}
              aria-label=${this.inProgress ? this.#i18n.t.stop : this.#i18n.t.send} @click=${() => this.send()}>
              <svg viewBox="0 0 20 20" aria-hidden="true" fill=${this.inProgress ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d=${this.inProgress ? STOP : SEND} /></svg>
            </button>
          </div>
        </div>
      </div>
      <slot name="footer"></slot>
      ${invalid ? html`<span class="error" id="error" part="error" data-name="error-text">${this.errorText || this.#i18n.t.messageTooLong}</span>` : nothing}
    `;
  }
}

if (!customElements.get('pf-prompt-input')) customElements.define('pf-prompt-input', PfPromptInput);

declare global {
  interface HTMLElementTagNameMap {
    'pf-prompt-input': PfPromptInput;
  }
}
