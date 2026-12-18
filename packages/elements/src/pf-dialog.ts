import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { dialog } from './messages/dialog';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...dialog };

/** Why a dialog is closing. */
export type DialogCloseReason = 'escape' | 'backdrop' | 'button' | 'method' | 'form';
/** Dialog and panel widths: 320, 400, 500, 600, 700px. */
export type DialogSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const DIALOG_TAGS = new Set(['pf-dialog', 'pf-side-panel']);
/** The sizes in pixels, as the stylesheet sets them. */
const SIZES: Record<DialogSize, number> = { xs: 320, sm: 400, md: 500, lg: 600, xl: 700 };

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
    background: var(--token-surface-foreground, var(--surface1, Canvas));
    color: var(--token-text-foreground, var(--text-color, CanvasText));
    box-shadow: var(--token-shadow-3, 0 25px 50px -12px rgb(0 0 0 / 0.25));
  }
  dialog:not([open]) { display: none; }
  dialog::backdrop { background: rgb(0 0 0 / 0.5); }

  .header, .footer {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: var(--token-surface-1, var(--surface1, Canvas));
  }
  .header { border-bottom: 1px solid var(--token-border-muted, var(--surface3, #ddd)); }
  .footer {
    justify-content: flex-end;
    border-top: 1px solid var(--token-border-muted, var(--surface3, #ddd));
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
  .subtitle { margin: 0; color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.875rem; }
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
  .close:hover { background: var(--token-surface-0, var(--surface2, rgb(0 0 0 / 0.06))); }
  .close:focus-visible {
    outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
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
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String },
    subheading: { type: String },
    label: { type: String },
    size: { type: String, reflect: true },
    persistent: { type: Boolean },
    hideClose: { type: Boolean, attribute: 'hide-close' },
    flush: { type: Boolean, reflect: true },
  };
  declare open: boolean;
  declare heading: string | undefined;
  declare subheading: string | undefined;
  declare label: string | undefined;
  declare size: DialogSize;
  declare persistent: boolean;
  declare hideClose: boolean;
  declare flush: boolean;

  /** The open state last reported (or found on connect), so pf-toggle fires only for changes. */
  #reported: boolean | undefined;

  constructor() {
    super();
    this.open = false;
    this.persistent = false;
    this.hideClose = false;
    this.flush = false;
  }

  /** Opens without trapping focus or blocking the page (`show()`), instead of `showModal()`. */
  protected abstract get opensModeless(): boolean;
  /** The role of the inner dialog. */
  protected get dialogRole(): 'dialog' | 'alertdialog' {
    return 'dialog';
  }
  /** Inline style for the inner dialog. */
  protected get dialogStyle(): string | undefined {
    return undefined;
  }
  /** Extra content at the dialog's edge (the side panel's resize handle). */
  protected renderEdge(): unknown {
    return nothing;
  }
  /** The localized text. */
  protected get text() {
    return this.#i18n.t;
  }
  /** Whether a click on the backdrop asks to close. */
  protected get closesOnBackdrop(): boolean {
    return !this.persistent;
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
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('submit', this.#onSubmit);
    this.ownerDocument.removeEventListener('click', this.#onTrigger);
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
        style=${this.dialogStyle ?? nothing}
        @cancel=${this.#onCancel} @close=${this.#onNativeClose}>
        ${this.renderEdge()}
        <header class="header" part="header" ?hidden=${!header}>
          <div class="titles">
            <h2 class="title" id="title" part="title" ?hidden=${!titled}>${this.heading}<slot name="title" @slotchange=${refresh}></slot></h2>
            ${this.subheading ? html`<p class="subtitle" part="subtitle">${this.subheading}</p>` : nothing}
          </div>
          <div class="actions" part="actions" ?hidden=${!this.#has('actions')}><slot name="actions" @slotchange=${refresh}></slot></div>
          ${this.hideClose
            ? nothing
            : html`<button class="close" part="close" type="button" aria-label=${this.#i18n.t.close} @click=${() => this.#requestClose('button')}>${closeIcon}</button>`}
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
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open } }));
    }
  }

  /** The innermost dialog element an event passed through is this one (not a dialog nested in it). */
  #ours(event: Event): boolean {
    const host = event.composedPath().find((el) => el instanceof Element && DIALOG_TAGS.has(el.localName));
    return host === this;
  }

  #requestClose(reason: DialogCloseReason): void {
    const event = new CustomEvent('pf-close', { detail: { reason }, cancelable: true });
    if (this.dispatchEvent(event)) this.open = false;
  }

  /** Esc on a modal dialog: the browser would close it; ask first. */
  #onCancel = (event: Event): void => {
    event.preventDefault();
    if (!this.persistent) this.#requestClose('escape');
  };

  /** Closed by the browser: keep `open` in step. */
  #onNativeClose = (): void => {
    if (this.open) this.open = false;
  };

  /** Esc in a modeless dialog (the browser does nothing there). */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.opensModeless && this.open && !this.persistent && !event.defaultPrevented && this.#ours(event)) {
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

  /** A `data-dialog="<id>"` element anywhere toggles this one. */
  #onTrigger = (event: MouseEvent): void => {
    if (!this.id) return;
    const trigger = (event.target as Element).closest?.('[data-dialog]');
    if (trigger && trigger.getAttribute('data-dialog') === this.id && !this.contains(trigger)) this.toggle();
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
 * @prop persistent - Esc and the backdrop don't ask to close; the close
 * button, `data-close` and `close()` still close it.
 * @prop hide-close - No close button.
 * @prop flush - No padding around the content.
 * @event pf-close - Cancelable; `detail.reason` is `escape`, `backdrop`, `button` or `form`. Doesn't bubble.
 * @event pf-toggle - Opened or closed, by any path; `detail.open`. Doesn't bubble.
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
    return this.modeless;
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
 * @prop heading, subheading, label, persistent, hide-close, flush - As for `<pf-dialog>`.
 * @prop backdrop - Dims and blocks the page: a modal panel. A click on the backdrop closes it.
 * @prop contained - Inside its nearest positioned ancestor instead of the viewport;
 * always modeless.
 * @prop resizable - A handle on the inner edge: drag it, or focus it and use the arrow keys
 * (Shift for bigger steps, Home and End for the limits), to change the width. Reflected.
 * @prop width - The width in pixels, in place of `size`. Set by resizing; set it to widen the
 * panel from script.
 * @prop min-width - The narrowest it resizes to, in pixels (default 320).
 * @prop max-width - The widest it resizes to, in pixels (default the viewport less 48px; the whole
 * width under 640px).
 * @event pf-close, pf-toggle - As for `<pf-dialog>`.
 * @event pf-resize - The width was changed with the handle: `{ width }`, after a drag ends or a key.
 * @csspart dialog, header, title, subtitle, actions, close, body, footer, resize-handle
 */
export class PfSidePanel extends PfDialogBase {
  static override properties = {
    ...PfDialogBase.properties,
    side: { type: String, reflect: true },
    backdrop: { type: Boolean, reflect: true },
    contained: { type: Boolean, reflect: true },
    resizable: { type: Boolean, reflect: true },
    width: { type: Number },
    minWidth: { type: Number, attribute: 'min-width' },
    maxWidth: { type: Number, attribute: 'max-width' },
  };
  declare side: 'left' | 'right';
  declare backdrop: boolean;
  declare contained: boolean;
  declare resizable: boolean;
  declare width: number | undefined;
  declare minWidth: number;
  declare maxWidth: number | undefined;

  /** The drag in progress: where it started and the width then. */
  #drag: { x: number; width: number } | null = null;

  static override styles = [
    shared,
    css`
      dialog {
        top: 0;
        right: 0;
        width: min(var(--_width, 320px), 100vw);
        height: 100dvh;
      }
      :host([side='left']) dialog {
        --_from: translateX(-100%);
        right: auto;
        left: 0;
      }
      :host([contained]) dialog {
        position: absolute;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
      }
      .resize {
        position: absolute;
        z-index: 1;
        top: 0;
        bottom: 0;
        left: 0;
        width: 8px;
        cursor: col-resize;
        touch-action: none;
      }
      :host([side='left']) .resize { right: 0; left: auto; }
      :host([side='left']) .resize::after { right: 0; left: auto; }
      .resize::after {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        width: 2px;
        content: '';
        background: transparent;
        transition: background 120ms;
      }
      .resize:hover::after, .resize:focus-visible::after, .resize.dragging::after {
        background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      }
      .resize:focus-visible { outline: none; }
      .resize.dragging ~ * { user-select: none; }
    `,
  ];

  constructor() {
    super();
    this.size = 'xs';
    this.side = 'right';
    this.backdrop = false;
    this.contained = false;
    this.resizable = false;
    this.minWidth = 320;
  }

  protected override get opensModeless(): boolean {
    return this.contained || !this.backdrop;
  }

  protected override get dialogStyle(): string | undefined {
    if (this.width) return `--_width: ${this.#clamp(this.width)}px`;
    // Resizable, its size is kept within the limits from the start.
    return this.resizable ? `--_width: ${this.#clamp(SIZES[this.size] ?? SIZES.xs)}px` : undefined;
  }

  /** The widest it may be: `max-width`, and never wider than its viewport or container less 48px. */
  get #max(): number {
    const room = this.contained ? (this.offsetParent?.clientWidth ?? innerWidth) : innerWidth;
    // On a small screen it may fill the width; elsewhere a strip of the page stays in view.
    return Math.max(this.minWidth, Math.min(this.maxWidth ?? Infinity, room < 640 ? room : room - 48));
  }

  #clamp(width: number): number {
    return Math.round(Math.min(this.#max, Math.max(this.minWidth, width)));
  }

  /** The width now: `width`, else its size's, within the limits. */
  get #current(): number {
    return this.#clamp(this.width ?? SIZES[this.size] ?? SIZES.xs);
  }

  #resize(width: number, report: boolean): void {
    const next = this.#clamp(width);
    if (next === this.width && !report) return;
    this.width = next;
    if (report) this.dispatchEvent(new CustomEvent('pf-resize', { detail: { width: next }, bubbles: true, composed: true }));
  }

  #onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    (event.currentTarget as HTMLElement).classList.add('dragging');
    this.#drag = { x: event.clientX, width: this.#current };
  };

  #onPointerMove = (event: PointerEvent): void => {
    if (!this.#drag) return;
    const moved = event.clientX - this.#drag.x;
    this.#resize(this.#drag.width + (this.side === 'left' ? moved : -moved), false);
  };

  #onPointerUp = (event: PointerEvent): void => {
    if (!this.#drag) return;
    this.#drag = null;
    (event.currentTarget as HTMLElement).classList.remove('dragging');
    this.#resize(this.#current, true);
  };

  #onHandleKey = (event: KeyboardEvent): void => {
    const step = event.shiftKey ? 64 : 16;
    // The arrow that points away from the panel's edge widens it.
    const wider = this.side === 'left' ? 'ArrowRight' : 'ArrowLeft';
    const narrower = this.side === 'left' ? 'ArrowLeft' : 'ArrowRight';
    const width = this.#current;
    const next =
      event.key === wider ? width + step : event.key === narrower ? width - step : event.key === 'Home' ? this.minWidth : event.key === 'End' ? this.#max : null;
    if (next === null) return;
    event.preventDefault();
    this.#resize(next, true);
  };

  protected override renderEdge(): unknown {
    if (!this.resizable) return nothing;
    const width = this.#current;
    return html`<div class="resize" part="resize-handle" role="separator" tabindex="0" aria-orientation="vertical"
      aria-label=${this.text.resizePanel} aria-valuenow=${width} aria-valuemin=${this.minWidth} aria-valuemax=${Math.round(this.#max)}
      @pointerdown=${this.#onPointerDown} @pointermove=${this.#onPointerMove} @pointerup=${this.#onPointerUp} @pointercancel=${this.#onPointerUp}
      @keydown=${this.#onHandleKey}></div>`;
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
