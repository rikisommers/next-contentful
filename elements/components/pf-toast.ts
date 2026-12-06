import { PfEnhancer, prefersReducedMotion } from '../base';

/**
 * @category Overlays
 * @description A notification that dismisses itself after `timeout` ms. The timer pauses while the
 * pointer is over it or focus is inside it, so there's time to read it. Dismissing plays the exit
 * animation (pf-overlays.css), then fires `pf-dismiss` for the owner to remove it.
 * @slot - One `.pf-toast`. A button with `data-dismiss` inside it dismisses.
 * @prop timeout - Milliseconds before it dismisses itself; 0 keeps it until dismissed.
 * @event pf-dismiss - Dismissed (by the timer or the button), after the exit animation.
 */
export class PfToast extends PfEnhancer {
  static override properties = { timeout: { type: Number } };
  declare timeout: number;

  #timer: ReturnType<typeof setTimeout> | null = null;
  #remaining = 0;
  #startedAt = 0;
  #hovered = false;
  #focused = false;
  #leaving = false;

  constructor() {
    super();
    this.timeout = 0;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('pointerenter', this.#onEnter);
    this.addEventListener('pointerleave', this.#onLeave);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stop();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('pointerenter', this.#onEnter);
    this.removeEventListener('pointerleave', this.#onLeave);
    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  protected override firstUpdated(): void {
    this.#remaining = this.timeout;
    this.#run();
  }

  /** Plays the exit animation, then fires `pf-dismiss`. */
  dismiss(): void {
    if (this.#leaving) return;
    this.#leaving = true;
    this.#stop();
    const done = () => this.dispatchEvent(new CustomEvent('pf-dismiss', { bubbles: true }));
    const toast = this.firstElementChild as HTMLElement | null;
    if (!toast || prefersReducedMotion() || typeof toast.getAnimations !== 'function') {
      done();
      return;
    }
    this.setAttribute('leaving', '');
    const animations = toast.getAnimations();
    if (!animations.length) done();
    else Promise.allSettled(animations.map((a) => a.finished)).then(done);
  }

  #run(): void {
    if (this.#leaving || this.#timer || this.#remaining <= 0 || this.#hovered || this.#focused) return;
    this.#startedAt = Date.now();
    this.#timer = setTimeout(() => this.dismiss(), this.#remaining);
  }

  #stop(): void {
    if (!this.#timer) return;
    clearTimeout(this.#timer);
    this.#timer = null;
    this.#remaining = Math.max(0, this.#remaining - (Date.now() - this.#startedAt));
  }

  #onClick = (event: Event): void => {
    if ((event.target as Element).closest?.('[data-dismiss]')) this.dismiss();
  };

  #onEnter = (): void => {
    this.#hovered = true;
    this.#stop();
  };

  #onLeave = (): void => {
    this.#hovered = false;
    this.#run();
  };

  #onFocusIn = (): void => {
    this.#focused = true;
    this.#stop();
  };

  #onFocusOut = (event: FocusEvent): void => {
    if (this.contains(event.relatedTarget as Node | null)) return;
    this.#focused = false;
    this.#run();
  };
}
if (!customElements.get('pf-toast')) customElements.define('pf-toast', PfToast);
