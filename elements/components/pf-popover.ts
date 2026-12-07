import { PfEnhancer } from './base';

type Placement = 'top' | 'right' | 'bottom' | 'left';

const OPEN_DELAY = 80;
const CLOSE_DELAY = 200;
const GAP = 8;

/** Whether the browser places popovers with CSS anchor positioning. */
const hasAnchorPositioning = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('anchor-name: --pf');

/**
 * @category Overlays
 * @description Enhances a native popover: a `button[popovertarget]` and its `[popover]`. The
 * browser already opens and closes it (click, Enter, Esc, a click outside), puts it in the top
 * layer and links the button to it, and CSS anchor positioning places it beside the button
 * (`pf-overlays.css`); all before any JavaScript. This element adds opening on hover for mouse and
 * pen (with `hover`), and places the popover itself in browsers without anchor positioning.
 * @slot - A `button.pf-popover__trigger[popovertarget]` and its `.pf-popover[popover]`.
 * @prop hover - Also open while a mouse or pen rests on the button. A click then keeps it open.
 * @prop placement - `top`, `right` (default), `bottom` or `left`; only for the fallback placement
 * (CSS uses the `pf-popover--{placement}` class).
 */
export class PfPopover extends PfEnhancer {
  static override properties = { hover: { type: Boolean }, placement: { type: String } };
  declare hover: boolean;
  declare placement: Placement;

  #timer: ReturnType<typeof setTimeout> | null = null;
  /** Opened by hovering, not by a click: leaving closes it. */
  #byHover = false;

  constructor() {
    super();
    this.hover = false;
    this.placement = 'right';
    this.addEventListener('pointerover', this.#onEnter);
    this.addEventListener('pointerout', this.#onLeave);
    this.addEventListener('click', this.#onClick);
    // `toggle` doesn't bubble, but a capturing listener on an ancestor still hears it.
    this.addEventListener('toggle', this.#onToggle, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#unfollow();
    this.#clear();
  }

  #trigger(): HTMLElement | null {
    return this.querySelector('[popovertarget]');
  }

  #popover(): HTMLElement | null {
    return this.querySelector('[popover]');
  }

  #isOpen(): boolean {
    const popover = this.#popover();
    return !!popover && safeMatches(popover, ':popover-open');
  }

  #clear() {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  #onEnter = (event: PointerEvent) => {
    if (!this.hover || event.pointerType === 'touch') return;
    if (this.contains(event.relatedTarget as Node | null)) return;
    this.#clear();
    if (this.#isOpen()) return;
    this.#timer = setTimeout(() => {
      this.#byHover = true;
      this.#popover()?.showPopover?.();
    }, OPEN_DELAY);
  };

  #onLeave = (event: PointerEvent) => {
    if (!this.hover || event.pointerType === 'touch') return;
    // Moving between the button and the popover (both inside this element) isn't leaving.
    if (this.contains(event.relatedTarget as Node | null)) return;
    this.#clear();
    if (!this.#byHover) return;
    this.#timer = setTimeout(() => {
      this.#byHover = false;
      this.#popover()?.hidePopover?.();
    }, CLOSE_DELAY);
  };

  #onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest?.('[popovertarget]')) return;
    this.#clear();
    // Hovering opened it: the click pins it open instead of toggling it shut.
    if (this.#byHover && this.#isOpen()) {
      event.preventDefault();
      this.#byHover = false;
    }
  };

  #onToggle = (event: Event) => {
    if (event.target !== this.#popover()) return; // a popover nested inside
    const open = (event as ToggleEvent).newState === 'open';
    if (!open) this.#byHover = false;
    if (hasAnchorPositioning()) return;
    if (open) {
      this.#place();
      addEventListener('scroll', this.#place, { passive: true, capture: true });
      addEventListener('resize', this.#place, { passive: true });
    } else {
      this.#unfollow();
    }
  };

  #unfollow() {
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  /** Fallback placement beside the button, kept inside the viewport. */
  #place = () => {
    const trigger = this.#trigger();
    const popover = this.#popover();
    if (!trigger || !popover) return;
    const t = trigger.getBoundingClientRect();
    const p = popover.getBoundingClientRect();
    const midX = t.left + t.width / 2 - p.width / 2;
    const midY = t.top + t.height / 2 - p.height / 2;
    const spots: Record<Placement, [number, number]> = {
      top: [midX, t.top - p.height - GAP],
      right: [t.right + GAP, midY],
      bottom: [midX, t.bottom + GAP],
      left: [t.left - p.width - GAP, midY],
    };
    let [x, y] = spots[this.placement] ?? spots.right;
    // Flip to the other side when it doesn't fit.
    if (this.placement === 'right' && x + p.width > innerWidth) x = spots.left[0];
    if (this.placement === 'left' && x < 0) x = spots.right[0];
    if (this.placement === 'bottom' && y + p.height > innerHeight) y = spots.top[1];
    if (this.placement === 'top' && y < 0) y = spots.bottom[1];
    const clamp = (v: number, max: number) => Math.min(Math.max(GAP, v), Math.max(GAP, max - GAP));
    popover.style.position = 'fixed';
    popover.style.margin = '0';
    popover.style.inset = 'auto';
    popover.style.left = `${clamp(x, innerWidth - p.width)}px`;
    popover.style.top = `${clamp(y, innerHeight - p.height)}px`;
  };
}

/** `matches()` throws for selectors the browser doesn't know (`:popover-open` in older ones). */
function safeMatches(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}

if (!customElements.get('pf-popover')) customElements.define('pf-popover', PfPopover);

declare global {
  interface HTMLElementTagNameMap {
    'pf-popover': PfPopover;
  }
}
