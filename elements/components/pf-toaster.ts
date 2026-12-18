import { css, html, nothing, svg, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PfComponent } from './component';
import { prefersReducedMotion } from './env';
import { cssEasing, duration, easing } from './motion';
import type { Toast, ToastPosition } from './toast-types';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { toaster } from './messages/toaster';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...toaster };

interface Timer {
  total: number;
  remaining: number;
  resumedAt: number;
  paused: boolean;
  hovered: boolean;
  focused: boolean;
  handle: ReturnType<typeof setTimeout> | null;
}

const ICONS: Record<string, string> = {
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

/** How long removal waits for the exit animation before taking the toast down anyway (a hidden tab). */
const EXIT_FALLBACK_MS = 400;

/** Errors and warnings interrupt; the rest are read politely by the region. */
const isUrgent = (toast: Toast) => toast.type === 'error' || toast.type === 'warning';

/**
 * @category Overlays
 * @description The toasts in one corner of the screen. Renders a polite live
 * region and each toast in it: icon, title, message, an optional action and close button, and an
 * optional countdown bar. Runs each toast's timeout, held while focus is inside the toast (and
 * while hovered, with `pauseOnHover`), and its entrance and exit. Sits in the top layer
 * (a manual popover), above modal dialogs. Usually created by `ToasterService.show()`
 * (`toaster.ts`), one per corner; it can also be placed in the page and fed with `addToast()`.
 * @prop position - The corner: `top-left`, `top-center`, `top-right`, `bottom-left`,
 *   `bottom-center`, `bottom-right` (default).
 * @event pf-dismiss - A toast went; `detail.id`. Bubbles.
 * @csspart region, toast, icon, title, message, action, close, progress
 */
export class PfToaster extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    position: { type: String, reflect: true },
    _toasts: { state: true },
  };
  declare position: ToastPosition;
  declare _toasts: Toast[];

  static override styles = css`
    :host { display: contents; }
    /* The popover's UA box (it fills the viewport) back to nothing: the region places itself. */
    :host([popover]) {
      display: block;
      position: fixed;
      inset: auto;
      width: auto;
      height: auto;
      margin: 0;
      padding: 0;
      overflow: visible;
      border: 0;
      background: transparent;
      color: inherit;
    }
    .region {
      position: fixed;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      width: min(24rem, calc(100vw - 2rem));
      pointer-events: none; /* even empty, it covers its corner: only the toasts take clicks */
    }
    :host([position^='top']) .region { top: 1rem; }
    :host(:not([position^='top'])) .region { bottom: 1rem; }
    :host([position$='left']) .region { left: 1rem; }
    :host([position$='right']) .region, :host(:not([position])) .region { right: 1rem; }
    :host([position$='center']) .region { left: 50%; translate: -50% 0; }

    .toast {
      --bg: #eff6ff;
      --border: #bfdbfe;
      --text: #1e40af;
      --icon: #60a5fa;
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      overflow: hidden;
      padding: 1rem;
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      background: var(--bg);
      box-shadow: var(--token-shadow-3, 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1));
      color: var(--text);
      font-size: 0.875rem;
      line-height: 1.25rem;
      pointer-events: auto;
      backdrop-filter: blur(4px);
    }
    .toast.dismissible { cursor: pointer; }
    .toast.success { --bg: #f0fdf4; --border: #bbf7d0; --text: #166534; --icon: #4ade80; }
    .toast.error { --bg: #fef2f2; --border: #fecaca; --text: #991b1b; --icon: #f87171; }
    .toast.warning { --bg: #fefce8; --border: #fef08a; --text: #854d0e; --icon: #facc15; }
    .icon { flex: none; width: 1.25rem; height: 1.25rem; color: var(--icon); }
    .body { flex: 1; min-width: 0; }
    .title { margin: 0 0 0.25rem; font-weight: 500; }
    .message { margin: 0; }
    .action {
      flex: none;
      padding: 0.125rem 0.5rem;
      border: 1px solid currentColor;
      border-radius: 0.375rem;
      background: none;
      color: inherit;
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .close {
      flex: none;
      width: 1.25rem;
      height: 1.25rem;
      padding: 0;
      border: 0;
      border-radius: 0.5rem;
      background: none;
      color: #9ca3af;
      cursor: pointer;
    }
    .close:hover { color: #111827; }
    .action:focus-visible, .close:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
    .progress { position: absolute; inset: auto 0 0; height: 3px; background: color-mix(in srgb, var(--icon) 30%, transparent); }
    .progress-fill { height: 100%; background: var(--icon); transform-origin: left center; }
  `;

  #timers = new Map<number, Timer>();
  #frame = 0;
  #entering = new Set<number>();
  #leaving = new Map<number, Promise<void>>();

  constructor() {
    super();
    this.position = 'bottom-right';
    this._toasts = [];
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    for (const timer of this.#timers.values()) if (timer.handle) clearTimeout(timer.handle);
    this.#timers.clear();
  }

  /** Adds a toast (what `ToasterService.show` calls). */
  addToast(toast: Toast): void {
    this._toasts = [...this._toasts, toast];
    this.#entering.add(toast.id);
    const timeout = toast.timeout ?? 0;
    if (timeout > 0) {
      this.#timers.set(toast.id, {
        total: timeout,
        remaining: timeout,
        resumedAt: performance.now(),
        paused: false,
        hovered: false,
        focused: false,
        handle: setTimeout(() => this.removeToast(toast.id), timeout),
      });
      if (toast.showProgress) this.#schedulePaint();
    }
    this.#raiseAboveModals();
  }

  /** Takes a toast down with the exit animation. Safe for one that has already gone. */
  removeToast(id: number): Promise<void> {
    const pending = this.#leaving.get(id);
    if (pending) return pending;
    if (!this._toasts.some((t) => t.id === id)) return Promise.resolve();
    this.#clearTimer(id);
    const el = this.renderRoot?.querySelector<HTMLElement>(`.toast[data-id="${id}"]`);
    let dropped = false;
    const drop = () => {
      if (dropped) return;
      dropped = true;
      this.#leaving.delete(id);
      this._toasts = this._toasts.filter((t) => t.id !== id);
      this.dispatchEvent(new CustomEvent('pf-dismiss', { detail: { id }, bubbles: true }));
    };
    let gone: Promise<void>;
    if (!el?.animate || prefersReducedMotion()) {
      drop();
      gone = Promise.resolve();
    } else {
      const exit = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-20px) scale(0.95)' }], {
        duration: duration.fast * 1000,
        easing: cssEasing(easing.inOutCubic),
        fill: 'forwards',
      }).finished;
      // A hidden tab may never finish the animation: the toast goes anyway once it would have.
      const fallback = new Promise((resolve) => setTimeout(resolve, EXIT_FALLBACK_MS));
      gone = Promise.race([exit, fallback]).then(drop, drop);
      this.#leaving.set(id, gone);
    }
    return gone;
  }

  /** Takes every toast down. */
  async clear(): Promise<void> {
    await Promise.all(this._toasts.map((t) => this.removeToast(t.id)));
  }

  /**
   * A modal dialog is in the top layer, out of z-index's reach. Showing this as a manual popover
   * joins that layer, and showing it again on each toast puts it above dialogs opened since.
   */
  #raiseAboveModals(): void {
    if (!('showPopover' in HTMLElement.prototype)) return;
    try {
      this.setAttribute('popover', 'manual');
      if (this.matches(':popover-open')) this.hidePopover();
      this.showPopover();
    } catch {
      this.removeAttribute('popover'); // an unshown popover is display: none
    }
  }

  #remaining(timer: Timer): number {
    return timer.paused ? timer.remaining : Math.max(0, timer.remaining - (performance.now() - timer.resumedAt));
  }

  /** The countdown bars follow the clock each frame; the timeout itself is a setTimeout. */
  #paint = (): void => {
    this.#frame = 0;
    for (const [id, timer] of this.#timers) {
      const bar = this.renderRoot?.querySelector<HTMLElement>(`.toast[data-id="${id}"] .progress-fill`);
      if (bar) bar.style.transform = `scaleX(${this.#remaining(timer) / timer.total})`;
    }
    this.#schedulePaint();
  };

  #schedulePaint(): void {
    if (this.#frame || typeof requestAnimationFrame !== 'function') return;
    const paints = this._toasts.some((t) => t.showProgress && this.#timers.has(t.id));
    if (paints) this.#frame = requestAnimationFrame(this.#paint);
  }

  #clearTimer(id: number): void {
    const timer = this.#timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.#timers.delete(id);
  }

  /** Pointer and focus hold a toast separately: letting go of one while the other holds keeps it. */
  #hold(id: number, hold: 'hovered' | 'focused', held: boolean): void {
    const timer = this.#timers.get(id);
    if (!timer) return;
    timer[hold] = held;
    if (timer.hovered || timer.focused) {
      if (timer.paused) return;
      if (timer.handle) clearTimeout(timer.handle);
      timer.remaining = this.#remaining(timer);
      timer.handle = null;
      timer.paused = true;
    } else if (timer.paused) {
      timer.resumedAt = performance.now();
      timer.paused = false;
      timer.handle = setTimeout(() => this.removeToast(id), timer.remaining);
      this.#schedulePaint();
    }
  }

  /** Focus held in a toast holds it; relatedTarget tells a move within a toast from one out of it. */
  #onFocusShift = (event: FocusEvent): void => {
    const toastOf = (node: EventTarget | null) => (node as Element | null)?.closest?.<HTMLElement>('.toast');
    const here = toastOf(event.target);
    if (!here || here === toastOf(event.relatedTarget)) return;
    this.#hold(Number(here.dataset.id), 'focused', event.type === 'focusin');
  };

  protected override updated(changed: PropertyValues<this>): void {
    if (!changed.has('_toasts')) return;
    for (const id of this.#entering) {
      const el = this.renderRoot.querySelector<HTMLElement>(`.toast[data-id="${id}"]`);
      if (el?.animate && !prefersReducedMotion()) {
        el.animate([{ opacity: 0, transform: 'translateY(-20px) scale(0.95)' }, { opacity: 1, transform: 'none' }], {
          duration: duration.fast * 1000,
          easing: cssEasing(easing.outCubic),
        });
      }
    }
    this.#entering.clear();
  }

  #toast(toast: Toast) {
    const kind = toast.type === 'default' ? 'info' : toast.type;
    return html`<div class="toast ${kind} ${toast.dismissible ? 'dismissible' : ''}" part="toast" data-id=${toast.id}
      role=${isUrgent(toast) ? 'alert' : nothing}
      @click=${() => toast.dismissible && this.removeToast(toast.id)}
      @pointerenter=${() => toast.pauseOnHover && this.#hold(toast.id, 'hovered', true)}
      @pointerleave=${() => toast.pauseOnHover && this.#hold(toast.id, 'hovered', false)}>
      <svg class="icon" part="icon" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
        ${svg`<path fill-rule="evenodd" clip-rule="evenodd" d=${ICONS[kind] ?? ICONS.info} />`}
      </svg>
      <div class="body">
        ${toast.title ? html`<p class="title" part="title">${toast.title}</p>` : nothing}
        <p class="message" part="message">${toast.message}</p>
      </div>
      ${toast.action
        ? html`<button class="action" part="action" type="button"
            @click=${(e: Event) => {
              e.stopPropagation();
              toast.action!.onTrigger();
              this.removeToast(toast.id);
            }}>${toast.action.label}</button>`
        : nothing}
      ${toast.closeButton
        ? html`<button class="close" part="close" type="button" aria-label=${this.#i18n.t.dismissNotification}
            @click=${(e: Event) => {
              e.stopPropagation();
              this.removeToast(toast.id);
            }}>
            <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">${svg`<path fill-rule="evenodd" clip-rule="evenodd" d=${CLOSE} />`}</svg>
          </button>`
        : nothing}
      ${toast.showProgress && (toast.timeout ?? 0) > 0
        ? html`<div class="progress" part="progress" aria-hidden="true"><div class="progress-fill"></div></div>`
        : nothing}
    </div>`;
  }

  protected override render() {
    return html`<div class="region" part="region" role="status" aria-live="polite"
      @focusin=${this.#onFocusShift} @focusout=${this.#onFocusShift}>
      ${repeat(this._toasts, (t) => t.id, (t) => this.#toast(t))}
    </div>`;
  }
}

if (!customElements.get('pf-toaster')) customElements.define('pf-toaster', PfToaster);

declare global {
  interface HTMLElementTagNameMap {
    'pf-toaster': PfToaster;
  }
}
