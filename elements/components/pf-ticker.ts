import { PfEnhancer } from './base';

/**
 * @category Display
 * @description Adds a pause button to a server-rendered ticker (`pf-ticker.css`). The scrolling
 * itself is CSS, so it runs before any JavaScript, pauses on hover and focus, and stops for
 * reduced motion. Moving content that runs longer than five seconds needs a way to pause it (WCAG
 * 2.2.2): this element shows the `.pf-ticker__toggle` button (hidden until it loads) and keeps
 * its `aria-pressed` in step. It also pauses the animation while the ticker is off screen.
 * @slot - One `.pf-ticker` holding a `.pf-ticker__label` (the text, read once), an
 * `aria-hidden` `.pf-ticker__track` of two identical `.pf-ticker__group`s, and a
 * `button.pf-ticker__toggle`.
 * @prop paused - Whether the ticker is paused. Reflected, so CSS can style it.
 * @event pf-toggle - The pause button changed `paused`; `detail` is `{ paused }`.
 */
export class PfTicker extends PfEnhancer {
  static override properties = { paused: { type: Boolean, reflect: true } };
  declare paused: boolean;
  #observer: IntersectionObserver | null = null;

  constructor() {
    super();
    this.paused = false;
    this.addEventListener('click', this.#onClick);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof IntersectionObserver === 'function') {
      this.#observer = new IntersectionObserver(([entry]) => this.toggleAttribute('offscreen', !entry.isIntersecting));
      this.#observer.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  protected override updated(): void {
    this.querySelector('.pf-ticker__toggle')?.setAttribute('aria-pressed', String(this.paused));
  }

  #onClick = (event: Event) => {
    if (!(event.target as Element).closest?.('.pf-ticker__toggle')) return;
    this.paused = !this.paused;
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { paused: this.paused } }));
  };
}

if (!customElements.get('pf-ticker')) customElements.define('pf-ticker', PfTicker);

declare global {
  interface HTMLElementTagNameMap {
    'pf-ticker': PfTicker;
  }
}
