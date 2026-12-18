import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { groupCorners, groupCornersReset } from './group-corners';
import './pf-tooltip';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { search } from './messages/search';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...search };

/**
 * @category Form Controls
 * @description A search field that tells the page what to search for, once typing pauses:
 * self-contained, with its label, a native `input type="search"`, an icon and a clear button in
 * shadow DOM. `pf-search` fires `delay` ms after the last keystroke, at once on Enter or when
 * cleared, and never twice in a row for the same text. Esc clears it (a second Esc goes on to
 * whatever is around it, a dialog say). It's form-associated: inside a `<form>` it submits as
 * `name`. Wrap it in `<search>` (or `role="search"`) to make it a landmark.
 * @prop value - The text. Reflects what's typed; set it to change it (doesn't fire `pf-search`).
 * @prop label - Its name (default "Search"); visible unless `hide-label`.
 * @prop hideLabel - Keeps the label for screen readers only (`hide-label`).
 * @prop placeholder - Hint text inside the field.
 * @prop delay - Milliseconds of quiet before `pf-search` (default 250).
 * @prop clearLabel - The clear button's name (`clear-label`, default "Clear search").
 * @prop name - Its form field name.
 * @prop disabled - Can't be typed in.
 * @prop hintText - Help under the field (`hint-text`); it describes the input.
 * @prop infoText - More about the field, in a tooltip on an info button at the end of the field (`info-text`).
 * @prop infoLabel - The info button's name (`info-label`, default "More information").
 * @event pf-search - The text to search for; `detail.value`. Bubbles.
 * @csspart label, field, input, clear, info, hint
 */
export class PfSearch extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    value: { type: String },
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    placeholder: { type: String },
    delay: { type: Number },
    clearLabel: { type: String, attribute: 'clear-label' },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    hintText: { type: String, attribute: 'hint-text' },
    infoText: { type: String, attribute: 'info-text' },
    infoLabel: { type: String, attribute: 'info-label' },
  };
  declare value: string;
  declare label: string | undefined;
  declare hideLabel: boolean;
  declare placeholder: string | undefined;
  declare delay: number;
  declare clearLabel: string | undefined;
  declare name: string | undefined;
  declare disabled: boolean;
  declare hintText: string | undefined;
  declare infoText: string | undefined;
  declare infoLabel: string | undefined;

  static override styles = [css`
    :host { display: flex; flex-direction: column; }
    .label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.25rem; }
    :host([hide-label]) .label {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .field {
      flex-grow: 1;
      align-items: center;
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      ${groupCorners('var(--token-input-radius, 0.375rem)')}
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: flex;
      gap: 0.375rem;
      padding: 0 0.25rem 0 0.625rem;
    }
    .field:focus-within { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); outline: 1px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    :host([disabled]) .field { opacity: 0.5; }
    .icon { flex: none; height: 1rem; opacity: 0.6; width: 1rem; }
    input {
      background: none;
      border: 0;
      color: inherit;
      flex: 1;
      font: inherit;
      font-size: 0.875rem;
      min-width: 0;
      outline: none;
      padding: 0.4375rem 0;
    }
    input::placeholder { color: color-mix(in srgb, currentColor 60%, transparent); }
    input::-webkit-search-cancel-button { appearance: none; }
    .clear {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      flex: none;
      height: 1.5rem;
      justify-content: center;
      padding: 0;
      width: 1.5rem;
    }
    .clear:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); }
    .clear:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .clear svg { height: 0.75rem; width: 0.75rem; }
    .info {
      background: none;
      border: 0;
      color: var(--subtext-color, inherit);
      cursor: help;
      display: inline-flex;
      padding: 0.25rem;
    }
    .info:focus-visible { border-radius: 50%; outline: 2px solid var(--accent-pri, currentColor); }
    .info svg { height: 0.875rem; width: 0.875rem; }
    .hint { color: var(--subtext-color, inherit); display: block; font-size: 0.8125rem; margin-top: 0.25rem; }
  `, groupCornersReset];

  #internals: ElementInternals | undefined;
  #timer: ReturnType<typeof setTimeout> | null = null;
  /** The text the last `pf-search` reported, so the same search isn't sent twice. */
  #sent: string | null = null;

  constructor() {
    super();
    this.value = '';
    this.hideLabel = false;
    this.delay = 250;
    this.disabled = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#cancel();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('name')) this.#internals?.setFormValue?.(this.value);
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  get #input(): HTMLInputElement | null | undefined {
    return this.renderRoot?.querySelector('input');
  }

  #cancel(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  /** Report the text now, unless it's what was last reported. */
  #send(): void {
    this.#cancel();
    if (this.value === this.#sent) return;
    this.#sent = this.value;
    this.dispatchEvent(new CustomEvent('pf-search', { detail: { value: this.value }, bubbles: true }));
  }

  #onInput = (event: Event): void => {
    event.stopPropagation(); // the element's event is pf-search
    this.value = (event.target as HTMLInputElement).value;
    this.#cancel();
    this.#timer = setTimeout(() => this.#send(), Math.max(0, this.delay));
  };

  #onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') {
      this.#send();
    } else if (event.key === 'Escape' && this.value) {
      // The first Esc clears; the next goes on to the page (a dialog closes, say).
      event.preventDefault();
      event.stopPropagation();
      this.clear();
    }
  };

  /** Empty the field and report it at once. */
  clear(): void {
    this.value = '';
    this.#send();
    this.#input?.focus();
  }

  protected override render() {
    return html`
      <label class="label" part="label" for="input">${(this.label ?? this.#i18n.t.search)}</label>
      <div class="field" part="field">
        <svg class="icon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg>
        <input id="input" part="input" type="search" .value=${live(this.value)} placeholder=${this.placeholder ?? nothing}
          ?disabled=${this.disabled} aria-describedby=${this.hintText ? 'hint' : nothing} autocomplete="off" enterkeyhint="search" spellcheck="false"
          @input=${this.#onInput} @keydown=${this.#onKeydown} @change=${(e: Event) => e.stopPropagation()} />
        ${this.value && !this.disabled
          ? html`<button class="clear" part="clear" type="button" aria-label=${(this.clearLabel ?? this.#i18n.t.clearSearch)} @click=${() => this.clear()}>
              <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>
            </button>`
          : nothing}
        ${this.infoText
          ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" aria-label=${(this.infoLabel ?? this.#i18n.t.moreInfo)}>
              <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.75M8 5h.01"/></svg>
            </button><span>${this.infoText}</span></pf-tooltip>`
          : nothing}
      </div>
      ${this.hintText ? html`<span class="hint" part="hint" id="hint">${this.hintText}</span>` : nothing}
    `;
  }
}

if (!customElements.get('pf-search')) customElements.define('pf-search', PfSearch);

declare global {
  interface HTMLElementTagNameMap {
    'pf-search': PfSearch;
  }
}
