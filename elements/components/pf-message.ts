import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { message } from './messages/message';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...message };

export type MessageType = 'default' | 'info' | 'success' | 'warning' | 'error';
export type MessageImpact = 'low' | 'high';

const ICONS: Partial<Record<MessageType, string>> = {
  success:
    'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
  error:
    'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
  warning:
    'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z',
  info: 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z',
};
const CLOSE =
  'M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z';

/**
 * @category Feedback
 * @description A message, self-contained: an inline note in the page (not a
 * toast, and not announced: give it `role="status"` or `role="alert"` only when it appears after
 * load). The text is the tag's content, so it is in the server HTML; the element draws the box,
 * the type's icon and, when `dismissible`, a close button that hides it.
 * @slot - The message text.
 * @slot heading - The title, instead of the `heading` attribute (keeps it in the server HTML).
 * @slot icon - Instead of the type's icon.
 * @slot actions - Buttons or links after the text.
 * @prop type - `default`, `info`, `success`, `warning` or `error`. Reflected.
 * @prop impact - `high` (tinted box, the default) or `low` (no box). Reflected.
 * @prop heading - The title.
 * @prop dismissible - Shows a close button.
 * @prop closeLabel - The close button's accessible name (default "Dismiss message").
 * @event pf-close - The close button was pressed; cancelable (cancel it to keep the message). Not cancelled, the tag gets `hidden`.
 * @cssprop --pf-message-bg, --pf-message-fg, --pf-message-icon - The box's colours (by default from the type).
 * @csspart box, icon, body, heading, close
 */
export class PfMessage extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    type: { reflect: true },
    impact: { reflect: true },
    heading: {},
    dismissible: { type: Boolean },
    closeLabel: { attribute: 'close-label' },
    _slottedHeading: { state: true },
  };
  declare type: MessageType;
  declare impact: MessageImpact;
  declare heading: string;
  declare dismissible: boolean;
  declare closeLabel: string | undefined;
  declare _slottedHeading: boolean;

  static override styles = css`
    :host {
      --_bg: var(--pf-message-bg, var(--token-feedback-background, color-mix(in srgb, var(--token-surface-background, var(--body-background-color, #fff)) 50%, transparent)));
      --_fg: var(--pf-message-fg, var(--token-text-foreground, var(--text-color, inherit)));
      --_icon: var(--pf-message-icon, currentColor);
      display: block;
    }
    :host([hidden]) { display: none; }
    :host([type='info']) { --_bg: var(--pf-message-bg, var(--token-feedback-info-background, #eff6ff)); --_fg: var(--pf-message-fg, var(--token-feedback-info-foreground, #1e40af)); --_icon: var(--pf-message-icon, var(--token-feedback-info-accent, #60a5fa)); }
    :host([type='success']) { --_bg: var(--pf-message-bg, var(--token-feedback-success-background, #f0fdf4)); --_fg: var(--pf-message-fg, var(--token-feedback-success-foreground, #166534)); --_icon: var(--pf-message-icon, var(--token-feedback-success-accent, #4ade80)); }
    :host([type='warning']) { --_bg: var(--pf-message-bg, var(--token-feedback-warning-background, #fefce8)); --_fg: var(--pf-message-fg, var(--token-feedback-warning-foreground, #854d0e)); --_icon: var(--pf-message-icon, var(--token-feedback-warning-accent, #ca8a04)); }
    :host([type='error']) { --_bg: var(--pf-message-bg, var(--token-feedback-error-background, #fef2f2)); --_fg: var(--pf-message-fg, var(--token-feedback-error-foreground, #991b1b)); --_icon: var(--pf-message-icon, var(--token-feedback-error-accent, #f87171)); }
    .box {
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      padding: 0.5rem;
      border-radius: var(--token-message-radius, 0.5rem);
      background: var(--_bg);
      color: var(--_fg);
      backdrop-filter: blur(12px);
    }
    :host([impact='low']) .box { background: none; backdrop-filter: none; padding-inline: 0; }
    .icon { display: contents; color: var(--_icon); }
    .icon svg, ::slotted([slot='icon']) { flex: none; width: 1.25em; height: 1.25em; }
    .body { flex: 1; min-width: 0; }
    .heading { font-weight: 500; }
    .heading:not(.filled) { display: none; }
    .row { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 0.5rem; }
    .close {
      flex: none;
      display: grid;
      place-items: center;
      width: 1.5rem;
      height: 1.5rem;
      margin: -0.125rem -0.125rem 0 0;
      padding: 0;
      border: 0;
      border-radius: 0.375rem;
      background: none;
      color: inherit;
      opacity: 0.7;
      cursor: pointer;
    }
    .close:hover { opacity: 1; }
    .close:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; opacity: 1; }
    .close svg { width: 1rem; height: 1rem; }
  `;

  constructor() {
    super();
    this.type = 'default';
    this.impact = 'high';
    this.heading = '';
    this.dismissible = false;
    this._slottedHeading = false;
  }

  /** The heading row shows only when there is a title (attribute or slotted). */
  #headingChange = (event: Event): void => {
    this._slottedHeading = (event.target as HTMLSlotElement).assignedNodes().length > 0;
  };

  #close = (): void => {
    const event = new CustomEvent('pf-close', { cancelable: true });
    if (this.dispatchEvent(event)) this.hidden = true;
  };

  protected override render() {
    const path = ICONS[this.type];
    return html`
      <div class="box" part="box">
        <span class="icon" part="icon"><slot name="icon">${path
          ? html`<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d=${path} /></svg>`
          : nothing}</slot></span>
        <div class="body" part="body">
          <div class="row">
            <div>
              <div class="heading ${this.heading || this._slottedHeading ? 'filled' : ''}" part="heading"><slot name="heading" @slotchange=${this.#headingChange}>${this.heading}</slot></div>
              <slot></slot>
            </div>
            <slot name="actions"></slot>
          </div>
        </div>
        ${this.dismissible
          ? html`<button class="close" part="close" type="button" aria-label=${(this.closeLabel ?? this.#i18n.t.dismissMessage)} @click=${this.#close}>
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d=${CLOSE} /></svg>
            </button>`
          : nothing}
      </div>
    `;
  }
}

if (!customElements.get('pf-message')) customElements.define('pf-message', PfMessage);

declare global {
  interface HTMLElementTagNameMap {
    'pf-message': PfMessage;
  }
}
