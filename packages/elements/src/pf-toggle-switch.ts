import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { toggleSwitch } from './messages/toggle-switch';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...toggleSwitch };

/**
 * @category Form Controls
 * @description An on/off switch, self-contained around the browser's own checkbox with
 * `role="switch"`, so Space toggles it and screen readers announce on and off. The label sits before
 * the switch (`label-position="after"` puts it after); `hide-label` keeps it for screen readers only.
 * Form-associated: it submits `value` under `name` while on.
 * @prop checked - On.
 * @prop label - The label; the tag's content is added before it.
 * @prop hintText - A line under the label (`hint-text`).
 * @prop labelPosition - `before` (default) or `after` the switch (`label-position`).
 * @prop hideLabel - The label for screen readers only (`hide-label`).
 * @prop disabled, required, name, value - As on a native checkbox (`value` "on").
 * @slot - Label content, before `label`.
 * @event pf-change - The user switched it: `{ checked }`. Bubbles, composed.
 * @csspart row, label, hint, switch
 * @cssprop --pf-switch-width, --pf-switch-height - The switch's size (2.25rem by 1.25rem).
 */
export class PfToggleSwitch extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'checked';
  static override properties = {
    checked: { type: Boolean, reflect: true },
    label: { type: String },
    hintText: { type: String, attribute: 'hint-text' },
    labelPosition: { type: String, attribute: 'label-position', reflect: true },
    hideLabel: { type: Boolean, attribute: 'hide-label' },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
  };
  declare checked: boolean;
  declare label: string;
  declare hintText: string | undefined;
  declare labelPosition: 'before' | 'after';
  declare hideLabel: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string | undefined;
  declare value: string;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: inline-block; font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    .row { align-items: center; cursor: pointer; display: inline-flex; gap: 0.625rem; }
    :host([label-position='after']) .row { flex-direction: row-reverse; }
    :host([disabled]) .row { cursor: not-allowed; opacity: 0.5; }
    .text { display: flex; flex-direction: column; }
    .hint { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    .switch {
      --_w: var(--pf-switch-width, 2.25rem);
      --_h: var(--pf-switch-height, 1.25rem);
      appearance: none;
      background: var(--token-switch-off, color-mix(in srgb, currentColor 25%, transparent));
      border: 0;
      border-radius: 999px;
      cursor: inherit;
      flex: none;
      height: var(--_h);
      margin: 0;
      position: relative;
      transition: background-color 150ms ease;
      width: var(--_w);
    }
    .switch::before {
      background: var(--token-switch-knob, #fff);
      border-radius: 50%;
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
      content: '';
      height: calc(var(--_h) - 4px);
      left: 2px;
      position: absolute;
      top: 2px;
      transition: translate 150ms ease;
      width: calc(var(--_h) - 4px);
    }
    .switch:checked { background: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .switch:checked::before { translate: calc(var(--_w) - var(--_h)) 0; }
    .switch:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .switch, .switch::before { transition: none; } }
  `;

  #internals: ElementInternals | undefined;
  #initial: boolean | null = null;

  constructor() {
    super();
    this.checked = false;
    this.label = '';
    this.labelPosition = 'before';
    this.hideLabel = false;
    this.disabled = false;
    this.required = false;
    this.value = 'on';
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#initial === null) this.#initial = this.hasAttribute('checked');
  }

  override focus(options?: FocusOptions): void {
    this.renderRoot?.querySelector('input')?.focus(options);
  }

  protected override updated(): void {
    const internals = this.#internals;
    if (!internals) return;
    internals.setFormValue?.(this.checked ? this.value : null);
    if (this.required && !this.checked) internals.setValidity?.({ valueMissing: true }, this.#i18n.t.turnOnToContinue, this.renderRoot.querySelector('input') ?? undefined);
    else internals.setValidity?.({});
  }

  formResetCallback(): void {
    this.checked = this.#initial ?? false;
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
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { checked: this.checked }, bubbles: true, composed: true }));
  };

  protected override render() {
    return html`<label class="row" part="row" data-name="toggle-switch"
      ><span class=${this.hideLabel ? 'text sr' : 'text'}><span class="label" part="label"><slot></slot>${this.label}</span>${this.hintText
        ? html`<span class="hint" part="hint" id="hint">${this.hintText}</span>`
        : nothing}</span
      ><input class="switch" part="switch" type="checkbox" role="switch" .checked=${live(this.checked)} ?disabled=${this.disabled}
        aria-required=${this.required ? 'true' : nothing} aria-describedby=${this.hintText ? 'hint' : nothing}
        @change=${this.#onChange} @input=${(e: Event) => e.stopPropagation()} /></label>`;
  }
}

if (!customElements.get('pf-toggle-switch')) customElements.define('pf-toggle-switch', PfToggleSwitch);

declare global {
  interface HTMLElementTagNameMap {
    'pf-toggle-switch': PfToggleSwitch;
  }
}
