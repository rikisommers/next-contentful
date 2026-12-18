import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import './pf-tooltip';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { reloadButton } from './messages/reload-button';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...reloadButton };

export type ReloadState = 'idle' | 'busy' | 'done' | 'error';

/** What `pf-reload` carries: hand it the work, and the button waits for it. */
export interface ReloadDetail {
  waitUntil(work: Promise<unknown>): void;
}

const DONE_MS = 1500;
const ERROR_MS = 3000;

/**
 * @category Actions
 * @description A button that runs an action and shows it working: the icon turns while the
 * action's promise runs, then the button says it's done or that it failed. Self-contained: the
 * button, icon and a status line for screen readers are in shadow DOM; the label is the tag's content.
 *
 * Give it the work either way: set `action` to a function returning a promise, or listen for
 * `pf-reload` and pass a promise to `event.detail.waitUntil()` (from React, `onpf-reload`). It
 * stays focusable while busy (`aria-disabled`), and a second press waits for the first.
 * @slot - The label. Leave it empty for an icon button and set `label`.
 * @slot icon - Replaces the default circular arrow.
 * @prop label - The accessible name when there's no text.
 * @prop action - A function returning a promise: the work a press runs.
 * @prop state - `idle`, `busy`, `done` or `error`. Reflected; read-only in practice.
 * @prop busyLabel - Announced while it runs (`busy-label`, default "Loading").
 * @prop doneLabel - Announced when it's done (`done-label`, default "Updated").
 * @prop errorLabel - Announced when it fails (`error-label`, default "Couldn't update").
 * @prop disabled - Can't be pressed.
 * @prop hasUpdates - Shows a dot on the button: the data changed since it was loaded (`has-updates`).
 *   The page sets it when it learns of an update and clears it after reloading.
 * @prop updatesSeverity - The dot's colour: `info` (default), `warning` or `error` (`updates-severity`).
 * @prop updatesLabel - Added to the name while there are updates (`updates-label`, default "Updates available").
 * An icon-only button shows its name in a tooltip on hover and keyboard focus.
 * @event pf-reload - Pressed; `detail.waitUntil(promise)` makes the button wait for that work. Bubbles.
 * @event pf-reloaded - The work finished; `detail.error` holds the failure, if any. Bubbles.
 * @csspart button, icon, dot, tooltip
 */
export class PfReloadButton extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    label: { type: String },
    state: { type: String, reflect: true },
    busyLabel: { type: String, attribute: 'busy-label' },
    doneLabel: { type: String, attribute: 'done-label' },
    errorLabel: { type: String, attribute: 'error-label' },
    disabled: { type: Boolean, reflect: true },
    hasUpdates: { type: Boolean, attribute: 'has-updates', reflect: true },
    updatesSeverity: { type: String, attribute: 'updates-severity', reflect: true },
    updatesLabel: { type: String, attribute: 'updates-label' },
    _iconOnly: { state: true },
  };
  declare label: string | undefined;
  declare state: ReloadState;
  declare busyLabel: string | undefined;
  declare doneLabel: string | undefined;
  declare errorLabel: string;
  declare disabled: boolean;
  declare hasUpdates: boolean;
  declare updatesSeverity: 'info' | 'warning' | 'error';
  declare updatesLabel: string | undefined;
  declare _iconOnly: boolean;

  /** The work a press runs (besides whatever `pf-reload` listeners hand over). */
  action: (() => Promise<unknown>) | undefined;

  static override styles = css`
    :host { display: inline-flex; }
    button {
      align-items: center;
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      border-radius: var(--token-input-radius, 0.375rem);
      color: var(--token-text-foreground, var(--text-color, inherit));
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      font-size: 0.875rem;
      gap: 0.5rem;
      min-height: 2rem;
      min-width: 2rem;
      justify-content: center;
      padding: 0.25rem 0.75rem;
    }
    button:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, var(--token-surface-background, var(--body-background-color, transparent))); }
    button:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    button[aria-disabled='true'] { cursor: progress; }
    :host([disabled]) button { cursor: not-allowed; opacity: 0.5; }
    :host([icon-only]) button { padding: 0.25rem; }
    .icon { display: inline-flex; flex: none; }
    .icon svg, ::slotted([slot='icon']) { height: 1rem; width: 1rem; }
    :host([state='busy']) .icon { animation: spin 0.9s linear infinite; }
    :host([state='done']) .icon { color: #15803d; }
    :host([state='error']) .icon { color: #b91c1c; }
    @keyframes spin { to { rotate: 1turn; } }
    @keyframes pulse { 50% { opacity: 0.4; } }
    @media (prefers-reduced-motion: reduce) {
      :host([state='busy']) .icon { animation: pulse 1.6s ease-in-out infinite; }
    }
    .wrap { display: inline-flex; position: relative; }
    .dot {
      background: var(--pf-reload-updates-info, var(--accent-pri, #2563eb));
      border: 2px solid var(--body-background-color, #fff);
      border-radius: 50%;
      height: 0.625rem;
      pointer-events: none;
      position: absolute;
      right: -0.1875rem;
      top: -0.1875rem;
      width: 0.625rem;
    }
    :host([updates-severity='warning']) .dot { background: var(--pf-reload-updates-warning, #d97706); }
    :host([updates-severity='error']) .dot { background: var(--pf-reload-updates-error, #dc2626); }
    .status, .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
  `;

  #run = 0;
  #timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.state = 'idle';
    this.errorLabel = "Couldn't update";
    this.disabled = false;
    this.hasUpdates = false;
    this.updatesSeverity = 'info';
    this._iconOnly = false;
  }

  protected override firstUpdated(): void {
    this.#checkText();
  }

  protected override updated(): void {
    this.toggleAttribute('icon-only', this._iconOnly);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.#timer) clearTimeout(this.#timer);
  }

  /** Run the action and the `pf-reload` listeners' work, as a press does. Resolves when it's done. */
  async reload(): Promise<void> {
    if (this.disabled || this.state === 'busy') return;
    if (this.#timer) clearTimeout(this.#timer);
    const run = ++this.#run;
    const work: Promise<unknown>[] = [];
    const detail: ReloadDetail = { waitUntil: (promise) => void work.push(Promise.resolve(promise)) };
    this.state = 'busy';
    this.dispatchEvent(new CustomEvent<ReloadDetail>('pf-reload', { detail, bubbles: true }));
    if (this.action) work.push(Promise.resolve().then(() => this.action?.()));
    let error: unknown;
    try {
      await Promise.all(work);
    } catch (failure) {
      error = failure;
    }
    if (run !== this.#run) return;
    this.state = error === undefined ? 'done' : 'error';
    this.dispatchEvent(new CustomEvent('pf-reloaded', { detail: { error }, bubbles: true }));
    this.#timer = setTimeout(() => {
      if (run === this.#run) this.state = 'idle';
    }, error === undefined ? DONE_MS : ERROR_MS);
  }

  #onClick = (): void => {
    void this.reload();
  };

  /** No text in the label slot: an icon button, named by `label`. */
  #checkText = (): void => {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    const text = (slot?.assignedNodes({ flatten: true }) ?? []).map((n) => n.textContent ?? '').join('').trim();
    this._iconOnly = text === '';
  };

  #status(): string {
    if (this.state === 'busy') return (this.busyLabel ?? this.#i18n.t.loading);
    if (this.state === 'done') return (this.doneLabel ?? this.#i18n.t.updated);
    if (this.state === 'error') return this.errorLabel;
    return '';
  }

  protected override render() {
    const busy = this.state === 'busy';
    const iconName = this._iconOnly && this.label ? (this.hasUpdates ? `${this.label}, ${(this.updatesLabel ?? this.#i18n.t.updatesAvailable)}` : this.label) : '';
    const button = html`<button part="button" type="button" slot="trigger" ?disabled=${this.disabled} aria-disabled=${busy ? 'true' : nothing}
        aria-label=${iconName || nothing} @click=${this.#onClick}>
        <span class="icon" part="icon"><slot name="icon"><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M13.5 2.5v3h-3"/></svg></slot></span>
        <slot @slotchange=${this.#checkText}></slot>
        ${this.hasUpdates && !iconName ? html`<span class="sr">, ${(this.updatesLabel ?? this.#i18n.t.updatesAvailable)}</span>` : nothing}
      </button>`;
    return html`
      <span class="wrap">
        ${iconName
          ? html`<pf-tooltip position="top" exportparts="tooltip">${button}<span aria-hidden="true">${iconName}</span></pf-tooltip>`
          : button}
        ${this.hasUpdates ? html`<span class="dot" part="dot"></span>` : nothing}
      </span>
      <span class="status" role="status">${this.#status()}</span>
    `;
  }
}

if (!customElements.get('pf-reload-button')) customElements.define('pf-reload-button', PfReloadButton);

declare global {
  interface HTMLElementTagNameMap {
    'pf-reload-button': PfReloadButton;
  }
}
