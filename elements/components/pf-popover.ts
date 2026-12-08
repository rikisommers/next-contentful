import { css, html } from 'lit';
import { PfComponent } from './component';

type Placement = 'top' | 'right' | 'bottom' | 'left';

const OPEN_DELAY = 80;
const CLOSE_DELAY = 200;
const GAP = 8;

/** Whether the browser places popovers with CSS anchor positioning. */
const hasAnchorPositioning = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('anchor-name: --pf');

/** `matches()` throws for selectors the browser doesn't know (`:popover-open` in older ones). */
function safeMatches(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}

/**
 * @category Overlays
 * @description A button that shows a small panel beside it (ATUI's tooltip and menu pattern),
 * self-contained: a native `button[popovertarget]` and `[popover]` in shadow DOM, the page's
 * trigger and content in slots. The browser opens and closes it (click, Enter, Esc, a click
 * outside) and puts it in the top layer; CSS anchor positioning places it beside the button, and
 * the element places it where that is missing. With `hover`, a mouse or pen resting on the button
 * opens it too, and a click then keeps it open.
 * @slot trigger - What the button shows (an icon or a dot). Decorative: `label` names the button.
 * @slot - The panel's content.
 * @prop label - The button's accessible name.
 * @prop placement - `top`, `right` (default), `bottom` or `left`; flips when there is no room.
 * @prop hover - Also open while a mouse or pen rests on the button.
 * @prop open - Whether it is open. Reflected; set it to open or close it.
 * @event pf-toggle - It opened or closed; `detail.open`. Doesn't bubble.
 * @csspart trigger, panel
 */
export class PfPopover extends PfComponent {
  static override properties = {
    label: { type: String },
    placement: { type: String, reflect: true },
    hover: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
  };
  declare label: string | undefined;
  declare placement: Placement;
  declare hover: boolean;
  declare open: boolean;

  static override styles = css`
    :host { display: inline-block; }
    .trigger {
      anchor-name: --pf-popover-trigger;
      display: inline-grid;
      place-items: center;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .trigger:focus-visible {
      outline: 2px solid var(--accent-pri, currentColor);
      outline-offset: 2px;
      border-radius: 999px;
    }
    .panel {
      position-anchor: --pf-popover-trigger;
      position-area: right;
      position-try-fallbacks: flip-inline, flip-block;
      inset: auto;
      margin: 0.5rem;
      max-width: min(20rem, calc(100vw - 2rem));
      padding: 0.75rem 1rem;
      border: 1px solid var(--surface3, #ccc);
      border-radius: 0.75rem;
      background: var(--surface1, #fff);
      color: var(--text-color, #111);
      box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
      font: inherit;
      opacity: 0;
      scale: 0.95;
      transition:
        opacity var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out),
        scale var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out),
        overlay var(--duration-fast, 0.2s) allow-discrete,
        display var(--duration-fast, 0.2s) allow-discrete;
    }
    .panel:popover-open { opacity: 1; scale: 1; }
    @starting-style {
      .panel:popover-open { opacity: 0; scale: 0.95; }
    }
    @media (prefers-reduced-motion: reduce) {
      .panel { transition: none; }
    }
    :host([placement='top']) .panel { position-area: top; position-try-fallbacks: flip-block, flip-inline; }
    :host([placement='bottom']) .panel { position-area: bottom; position-try-fallbacks: flip-block, flip-inline; }
    :host([placement='left']) .panel { position-area: left; }
  `;

  #timer: ReturnType<typeof setTimeout> | null = null;
  /** Opened by hovering, not by a click: leaving closes it. */
  #byHover = false;

  constructor() {
    super();
    this.placement = 'right';
    this.hover = false;
    this.open = false;
    this.addEventListener('pointerover', this.#onEnter);
    this.addEventListener('pointerout', this.#onLeave);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#unfollow();
    this.#clear();
  }

  get #panel(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.panel');
  }

  get #trigger(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.trigger');
  }

  #isOpen(): boolean {
    const panel = this.#panel;
    return !!panel && safeMatches(panel, ':popover-open');
  }

  /** `open` set by the page: open or close the native popover to match. */
  protected override updated(): void {
    if (this.open === this.#isOpen()) return;
    if (this.open) this.#panel?.showPopover?.();
    else this.#panel?.hidePopover?.();
  }

  /** Inside this popover: its slotted content, or its shadow DOM (button, panel). */
  #within(node: EventTarget | null): boolean {
    return node instanceof Node && (this.contains(node) || !!this.renderRoot?.contains(node));
  }

  #clear(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  #onEnter = (event: PointerEvent): void => {
    if (!this.hover || event.pointerType === 'touch') return;
    if (this.#within(event.relatedTarget)) return;
    this.#clear();
    if (this.#isOpen()) return;
    this.#timer = setTimeout(() => {
      this.#byHover = true;
      this.#panel?.showPopover?.();
    }, OPEN_DELAY);
  };

  #onLeave = (event: PointerEvent): void => {
    if (!this.hover || event.pointerType === 'touch') return;
    // Moving between the button and the panel (both inside this element) isn't leaving.
    if (this.#within(event.relatedTarget)) return;
    this.#clear();
    if (!this.#byHover) return;
    this.#timer = setTimeout(() => {
      this.#byHover = false;
      this.#panel?.hidePopover?.();
    }, CLOSE_DELAY);
  };

  #onClick = (event: MouseEvent): void => {
    this.#clear();
    // Hovering opened it: the click pins it open instead of toggling it shut.
    if (this.#byHover && this.#isOpen()) {
      event.preventDefault();
      this.#byHover = false;
    }
  };

  #onToggle = (event: Event): void => {
    const open = (event as ToggleEvent).newState === 'open';
    if (!open) this.#byHover = false;
    if (open !== this.open) {
      this.open = open;
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open } }));
    }
    if (hasAnchorPositioning()) return;
    if (open) {
      this.#place();
      addEventListener('scroll', this.#place, { passive: true, capture: true });
      addEventListener('resize', this.#place, { passive: true });
    } else {
      this.#unfollow();
    }
  };

  #unfollow(): void {
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  /** Fallback placement beside the button, kept inside the viewport. */
  #place = (): void => {
    const trigger = this.#trigger;
    const panel = this.#panel;
    if (!trigger || !panel) return;
    const t = trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const midX = t.left + t.width / 2 - p.width / 2;
    const midY = t.top + t.height / 2 - p.height / 2;
    const spots: Record<Placement, [number, number]> = {
      top: [midX, t.top - p.height - GAP],
      right: [t.right + GAP, midY],
      bottom: [midX, t.bottom + GAP],
      left: [t.left - p.width - GAP, midY],
    };
    let [x, y] = spots[this.placement] ?? spots.right;
    if (this.placement === 'right' && x + p.width > innerWidth) x = spots.left[0];
    if (this.placement === 'left' && x < 0) x = spots.right[0];
    if (this.placement === 'bottom' && y + p.height > innerHeight) y = spots.top[1];
    if (this.placement === 'top' && y < 0) y = spots.bottom[1];
    const clamp = (v: number, max: number) => Math.min(Math.max(GAP, v), Math.max(GAP, max - GAP));
    panel.style.position = 'fixed';
    panel.style.margin = '0';
    panel.style.inset = 'auto';
    panel.style.left = `${clamp(x, innerWidth - p.width)}px`;
    panel.style.top = `${clamp(y, innerHeight - p.height)}px`;
  };

  protected override render() {
    return html`
      <button class="trigger" part="trigger" type="button" popovertarget="panel" aria-label=${this.label ?? ''}
        @click=${this.#onClick}><slot name="trigger"></slot></button>
      <div class="panel" part="panel" id="panel" popover="auto" @toggle=${this.#onToggle}><slot></slot></div>
    `;
  }
}

if (!customElements.get('pf-popover')) customElements.define('pf-popover', PfPopover);

declare global {
  interface HTMLElementTagNameMap {
    'pf-popover': PfPopover;
  }
}
