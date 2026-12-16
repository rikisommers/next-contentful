import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

/** Why a dialog is closing. */
/**
 * Why a dialog is closing: `escape`, `backdrop` (a click on a modal's backdrop), `outside` (a click
 * outside a modeless `light-dismiss` one), `button` (its close button or a `data-close` element),
 * `form` (a `<form method="dialog">` inside), `method` (`close()`, `toggle()`, `open = false`, a
 * trigger).
 */
export type DialogCloseReason = 'escape' | 'backdrop' | 'outside' | 'button' | 'method' | 'form';
/** Dialog and panel widths: 320, 400, 500, 600, 700px. */
export type DialogSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const DIALOG_TAGS = new Set(['pf-dialog', 'pf-side-panel']);

const closeIcon = html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>`;

/** The look both share: a native dialog with a header, a scrolling body and a footer. */
const shared = css`
  :host { display: contents; }
  :host([size='xs']) { --_width: 320px; }
  :host([size='sm']) { --_width: 400px; }
  :host([size='md']) { --_width: 500px; }
  :host([size='lg']) { --_width: 600px; }
  :host([size='xl']) { --_width: 700px; }

  dialog {
    --_from: translateX(100%);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    position: fixed;
    inset: auto;
    z-index: 50;
    max-width: 100vw;
    max-height: 100dvh;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 0;
    background: var(--surface1, Canvas);
    color: var(--text-color, CanvasText);
    box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);
  }
  dialog:not([open]) { display: none; }
  dialog::backdrop { background: rgb(0 0 0 / 0.5); }

  .header, .footer {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: var(--surface1, Canvas);
  }
  .header { border-bottom: 1px solid var(--surface3, #ddd); }
  .footer {
    justify-content: flex-end;
    border-top: 1px solid var(--surface3, #ddd);
  }
  [hidden] { display: none !important; }
  .titles {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }
  .title { margin: 0; font-size: 1rem; font-weight: 600; }
  .subtitle { margin: 0; color: var(--subtext-color, inherit); font-size: 0.875rem; }
  .actions { display: flex; align-items: center; gap: 0.5rem; }
  .close {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 0.375rem;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  .close:hover { background: var(--surface2, rgb(0 0 0 / 0.06)); }
  .close:focus-visible {
    outline: 2px solid var(--accent-pri, currentColor);
    outline-offset: 2px;
  }
  .close svg { width: 1rem; height: 1rem; }

  /* The body scrolls between the header and footer. */
  .body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.75rem;
    min-height: 0;
    padding: 1rem;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  :host([flush]) .body { padding: 0; }
  /* The content scrolls itself (a table with its own scroller, say). */
  :host([no-scroll]) .body { overflow: hidden; }

  @media (prefers-reduced-motion: no-preference) {
    dialog {
      opacity: var(--_fade, 1);
      transform: var(--_from);
      transition:
        transform var(--duration-base, 0.3s) var(--ease-out-cubic, ease-out),
        opacity var(--duration-base, 0.3s) var(--ease-out-cubic, ease-out),
        display var(--duration-base, 0.3s) allow-discrete,
        overlay var(--duration-base, 0.3s) allow-discrete;
    }
    dialog[open] { opacity: 1; transform: none; }
    @starting-style {
      dialog[open] { opacity: var(--_fade, 1); transform: var(--_from); }
    }
    dialog::backdrop {
      opacity: 0;
      transition:
        opacity var(--duration-base, 0.3s) ease-out,
        display var(--duration-base, 0.3s) allow-discrete,
        overlay var(--duration-base, 0.3s) allow-discrete;
    }
    dialog[open]::backdrop { opacity: 1; }
    @starting-style {
      dialog[open]::backdrop { opacity: 0; }
    }
  }
`;

/**
 * What `<pf-dialog>` and `<pf-side-panel>` share: a native `<dialog>` they render themselves,
 * opened with `showModal()` (page inert, focus kept inside) or `show()` (modeless), a header with
 * the heading, subheading, actions and a close button, the body, and a footer. Esc, the close
 * button, a click on the backdrop and `data-close` elements inside ask to close with a cancelable
 * `pf-close`: if nothing cancels it, it closes itself and fires `pf-toggle`, so it works in plain
 * HTML and a framework only mirrors `pf-toggle`. Elements with `data-dialog="<id>"` anywhere toggle
 * the one with that `id`. A `<form method="dialog">` inside closes it (reason `form`).
 */
abstract class PfDialogBase extends PfComponent {
  static override properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String },
    subheading: { type: String },
    label: { type: String },
    size: { type: String, reflect: true },
    persistent: { type: Boolean },
    hideClose: { type: Boolean, attribute: 'hide-close' },
    flush: { type: Boolean, reflect: true },
    noScroll: { type: Boolean, attribute: 'no-scroll', reflect: true },
    noEscapeClose: { type: Boolean, attribute: 'no-escape-close' },
    noBackdropClose: { type: Boolean, attribute: 'no-backdrop-close' },
    lightDismiss: { type: Boolean, attribute: 'light-dismiss' },
    contained: { type: Boolean, reflect: true },
  };
  declare open: boolean;
  declare heading: string | undefined;
  declare subheading: string | undefined;
  declare label: string | undefined;
  declare size: DialogSize;
  declare persistent: boolean;
  declare hideClose: boolean;
  declare flush: boolean;
  declare noScroll: boolean;
  declare noEscapeClose: boolean;
  declare noBackdropClose: boolean;
  declare lightDismiss: boolean;
  declare contained: boolean;

  /** Why the pending close happens, for pf-toggle; `method` when nothing set it. */
  #closing: DialogCloseReason | undefined;
  /** The open state last reported (or found on connect), so pf-toggle fires only for changes. */
  #reported: boolean | undefined;

  constructor() {
    super();
    this.open = false;
    this.persistent = false;
    this.hideClose = false;
    this.flush = false;
    this.noScroll = false;
    this.noEscapeClose = false;
    this.noBackdropClose = false;
    this.lightDismiss = false;
    this.contained = false;
  }

  /** Opens without trapping focus or blocking the page (`show()`), instead of `showModal()`. */
  protected abstract get opensModeless(): boolean;
  /** The role of the inner dialog. */
  protected get dialogRole(): 'dialog' | 'alertdialog' {
    return 'dialog';
  }
  /** Whether a click on the backdrop asks to close. */
  protected get closesOnBackdrop(): boolean {
    return !this.persistent && !this.noBackdropClose;
  }
  /** Whether Esc asks to close. */
  get #closesOnEscape(): boolean {
    return !this.persistent && !this.noEscapeClose;
  }

  /** The native dialog in the shadow root. */
  get dialog(): HTMLDialogElement | null {
    return this.renderRoot?.querySelector('dialog') ?? null;
  }

  /** Opens it. */
  show(): void {
    this.open = true;
  }

  /** Closes it without asking. */
  close(): void {
    this.open = false;
  }

  /** Opens it if closed, closes it if open. */
  toggle(): void {
    this.open = !this.open;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#reported ??= this.open;
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('submit', this.#onSubmit);
    this.ownerDocument.addEventListener('click', this.#onTrigger);
    this.ownerDocument.addEventListener('keydown', this.#onTriggerKey);
    this.ownerDocument.addEventListener('pointerdown', this.#onOutside);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('submit', this.#onSubmit);
    this.ownerDocument.removeEventListener('click', this.#onTrigger);
    this.ownerDocument.removeEventListener('keydown', this.#onTriggerKey);
    this.ownerDocument.removeEventListener('pointerdown', this.#onOutside);
  }

  #has(slot: string): boolean {
    return !!this.querySelector(`:scope > [slot="${slot}"]`);
  }

  protected override render() {
    const titled = Boolean(this.heading) || this.#has('title');
    const header = titled || Boolean(this.subheading) || this.#has('actions') || !this.hideClose;
    const refresh = () => this.requestUpdate();
    return html`
      <dialog part="dialog" role=${this.dialogRole === 'alertdialog' ? 'alertdialog' : nothing}
        aria-labelledby=${titled ? 'title' : nothing} aria-label=${titled ? nothing : (this.label ?? nothing)}
        @cancel=${this.#onCancel} @close=${this.#onNativeClose}>
        <header class="header" part="header" ?hidden=${!header}>
          <div class="titles">
            <h2 class="title" id="title" part="title" ?hidden=${!titled}>${this.heading}<slot name="title" @slotchange=${refresh}></slot></h2>
            ${this.subheading ? html`<p class="subtitle" part="subtitle">${this.subheading}</p>` : nothing}
          </div>
          <div class="actions" part="actions" ?hidden=${!this.#has('actions')}><slot name="actions" @slotchange=${refresh}></slot></div>
          ${this.hideClose
            ? nothing
            : html`<button class="close" part="close" type="button" aria-label="Close" @click=${() => this.#requestClose('button')}>${closeIcon}</button>`}
        </header>
        <div class="body" part="body"><slot></slot></div>
        <footer class="footer" part="footer" ?hidden=${!this.#has('footer')}><slot name="footer" @slotchange=${refresh}></slot></footer>
      </dialog>
    `;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const dialog = this.dialog;
    if (dialog) {
      if (this.open && !dialog.open) {
        if (!this.opensModeless && typeof dialog.showModal === 'function') dialog.showModal();
        else if (typeof dialog.show === 'function') dialog.show();
        else dialog.setAttribute('open', '');
      } else if (!this.open && dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    }
    // Only real changes: the state the element connected with is the starting point.
    if (this.#reported !== this.open) {
      this.#reported = this.open;
      const detail = this.open ? { open: true } : { open: false, reason: this.#closing ?? 'method' };
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail }));
    }
    this.#closing = undefined;
  }

  /** The innermost dialog element an event passed through is this one (not a dialog nested in it). */
  #ours(event: Event): boolean {
    const host = event.composedPath().find((el) => el instanceof Element && DIALOG_TAGS.has(el.localName));
    return host === this;
  }

  #requestClose(reason: DialogCloseReason): void {
    const event = new CustomEvent('pf-close', { detail: { reason }, cancelable: true });
    if (this.dispatchEvent(event)) {
      this.#closing = reason;
      this.open = false;
    }
  }

  /** Esc on a modal dialog: the browser would close it; ask first. */
  #onCancel = (event: Event): void => {
    event.preventDefault();
    if (this.#closesOnEscape) this.#requestClose('escape');
  };

  /** Closed by the browser: keep `open` in step. */
  #onNativeClose = (): void => {
    if (this.open) this.open = false;
  };

  /** Esc in a modeless dialog (the browser does nothing there). */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.opensModeless && this.open && this.#closesOnEscape && !event.defaultPrevented && this.#ours(event)) {
      event.preventDefault();
      this.#requestClose('escape');
    }
  };

  /** A `<form method="dialog">` in the page's content: its dialog is this one (forms don't see into shadow roots). */
  #onSubmit = (event: SubmitEvent): void => {
    const form = event.target as HTMLFormElement;
    const method = (event.submitter?.getAttribute('formmethod') ?? form.getAttribute('method') ?? '').toLowerCase();
    if (method !== 'dialog' || !this.#ours(event)) return;
    event.preventDefault();
    this.#requestClose('form');
  };

  #onClick = (event: MouseEvent): void => {
    if (!this.#ours(event)) return;
    const path = event.composedPath();
    if (path.some((el) => el instanceof Element && el.hasAttribute('data-close'))) {
      this.#requestClose('button');
      return;
    }
    // A click on the modal's backdrop lands on the dialog itself, outside its box.
    const dialog = this.dialog;
    if (!this.opensModeless && this.closesOnBackdrop && dialog && path[0] === dialog) {
      const r = dialog.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
      if (!inside) this.#requestClose('backdrop');
    }
  };

  /** The `data-dialog="<id>"` element outside this one that an event came from, if any. */
  #triggerOf(event: Event): Element | null {
    if (!this.id) return null;
    const trigger = (event.target as Element).closest?.('[data-dialog]');
    return trigger && trigger.getAttribute('data-dialog') === this.id && !this.contains(trigger) ? trigger : null;
  }

  /** A `data-dialog="<id>"` element anywhere toggles this one. */
  #onTrigger = (event: MouseEvent): void => {
    if (this.#triggerOf(event)) this.toggle();
  };

  /** Enter and Space on a trigger that isn't a native control (which clicks by itself). */
  #onTriggerKey = (event: KeyboardEvent): void => {
    if ((event.key !== 'Enter' && event.key !== ' ') || event.defaultPrevented || !this.#triggerOf(event)) return;
    const origin = event.composedPath()[0];
    if (origin instanceof Element && origin.closest('button, a[href], input, select, textarea, summary')) return;
    event.preventDefault();
    this.toggle();
  };

  /** `light-dismiss`: a press outside a modeless one (not on its trigger) asks to close. */
  #onOutside = (event: PointerEvent): void => {
    if (!this.open || !this.lightDismiss || this.persistent || !this.opensModeless) return;
    if (event.composedPath().includes(this) || this.#triggerOf(event)) return;
    this.#requestClose('outside');
  };
}

/**
 * @category Overlays
 * @description A centred modal dialog: the page behind is inert and focus
 * stays inside. It renders its own native `<dialog>`, header and close button.
 * @slot - The content.
 * @slot title - The heading, if not given as `heading`.
 * @slot actions - Header controls before the close button.
 * @slot footer - A row of actions under the content.
 * @prop open - Reflected.
 * @prop heading - The heading; names the dialog.
 * @prop subheading - A line under the heading.
 * @prop label - Its accessible name when there is no heading.
 * @prop size - `xs` … `xl` (320–700px). Default `sm`.
 * @prop alert - An `alertdialog`: a confirmation that interrupts.
 * @prop modeless - Opens with `show()`: no backdrop, the page stays usable.
 * @prop persistent - Esc, the backdrop and outside presses don't ask to close; the close
 * button, `data-close` and `close()` still close it.
 * @prop no-escape-close - Esc doesn't ask to close (a backdrop click still does).
 * @prop no-backdrop-close - A backdrop click doesn't ask to close (Esc still does).
 * @prop light-dismiss - Modeless: a press outside it (not on its trigger) asks to close.
 * @prop contained - Inside its nearest positioned ancestor instead of the viewport; always modeless.
 * @prop hide-close - No close button.
 * @prop flush - No padding around the content.
 * @prop no-scroll - The body doesn't scroll: the content scrolls itself.
 * @event pf-close - Cancelable; `detail.reason` is `escape`, `backdrop`, `outside`, `button` or `form`. Doesn't bubble.
 * @event pf-toggle - Opened or closed, by any path; `detail.open`, and on closing `detail.reason`
 * (as for `pf-close`, or `method`). Once per change. Doesn't bubble.
 * @csspart dialog, header, title, subtitle, actions, close, body, footer
 */
export class PfDialog extends PfDialogBase {
  static override properties = {
    ...PfDialogBase.properties,
    alert: { type: Boolean },
    modeless: { type: Boolean },
  };
  declare alert: boolean;
  declare modeless: boolean;

  static override styles = [
    shared,
    css`
      :host { --_width: 400px; }
      dialog {
        --_from: translateY(100%);
        inset: 0;
        width: min(var(--_width), calc(100vw - 2rem));
        height: fit-content;
        max-height: min(90dvh, 48rem);
        margin: auto;
        border-radius: 0.5rem;
      }
      :host([contained]) dialog {
        position: absolute;
        max-width: calc(100% - 2rem);
        max-height: calc(100% - 2rem);
      }
    `,
  ];

  constructor() {
    super();
    this.size = 'sm';
    this.alert = false;
    this.modeless = false;
  }

  protected override get dialogRole(): 'dialog' | 'alertdialog' {
    return this.alert ? 'alertdialog' : 'dialog';
  }

  protected override get opensModeless(): boolean {
    return this.modeless || this.contained;
  }
}

/**
 * @category Overlays
 * @description A panel at one edge of the page, for secondary content or
 * forms beside it: full height, slides in from its edge. Modeless (the page stays usable) unless it
 * has a `backdrop`. To push the page aside instead of covering it, use `<pf-sidebar>`.
 * @slot - The content.
 * @slot title - The heading, if not given as `heading`.
 * @slot actions - Header controls before the close button.
 * @slot footer - A row of actions under the content.
 * @prop open - Reflected.
 * @prop side - `right` (default) or `left`.
 * @prop size - `xs` (default) … `xl` (320–700px).
 * @prop heading, subheading, label, persistent, no-escape-close, no-backdrop-close, light-dismiss,
 * contained, hide-close, flush, no-scroll - As for `<pf-dialog>`.
 * @prop backdrop - Dims and blocks the page: a modal panel. A click on the backdrop closes it.
 * @event pf-close, pf-toggle - As for `<pf-dialog>`.
 * @csspart dialog, header, title, subtitle, actions, close, body, footer
 */
export class PfSidePanel extends PfDialogBase {
  static override properties = {
    ...PfDialogBase.properties,
    side: { type: String, reflect: true },
    backdrop: { type: Boolean, reflect: true },
  };
  declare side: 'left' | 'right';
  declare backdrop: boolean;

  static override styles = [
    shared,
    css`
      dialog {
        top: 0;
        right: 0;
        width: min(var(--_width, 320px), 100vw);
        height: 100dvh;
      }
      /* The footer sits under short content and sticks to the bottom once the body scrolls. */
      .body { flex: 0 1 auto; }
      :host([side='left']) dialog {
        --_from: translateX(-100%);
        right: auto;
        left: 0;
      }
      :host([contained]) dialog {
        position: absolute;
        height: 100%;
        max-height: 100%;
      }
    `,
  ];

  constructor() {
    super();
    this.size = 'xs';
    this.side = 'right';
    this.backdrop = false;
  }

  protected override get opensModeless(): boolean {
    return this.contained || !this.backdrop;
  }
}

if (!customElements.get('pf-dialog')) customElements.define('pf-dialog', PfDialog);
if (!customElements.get('pf-side-panel')) customElements.define('pf-side-panel', PfSidePanel);

declare global {
  interface HTMLElementTagNameMap {
    'pf-dialog': PfDialog;
    'pf-side-panel': PfSidePanel;
  }
}
