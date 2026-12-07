import { PfEnhancer } from './base';

/**
 * @category Display
 * @description Marks a tile once it has scrolled into view, so CSS can play its entrance
 * (`pf-tile.css`: the image settles from a zoom). Everything else about a tile, hover effects
 * included, is CSS. The element is `display: contents`, so it doesn't change a grid's layout; it
 * watches its first child instead of itself. Without JavaScript, or for reduced motion, the tile
 * simply shows in its settled state.
 * @slot - One tile, usually a link (`a.group`).
 * @prop threshold - How much of the tile must be visible, 0–1 (default 0.5).
 */
export class PfTile extends PfEnhancer {
  static override properties = { threshold: { type: Number } };
  declare threshold: number;
  #observer: IntersectionObserver | null = null;

  constructor() {
    super();
    this.threshold = 0.5;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#observe();
  }

  /** Children may not exist yet in connectedCallback (while the HTML is parsed). */
  protected override firstUpdated(): void {
    this.#observe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  #observe() {
    if (this.#observer || this.hasAttribute('in-view')) return;
    const target = this.firstElementChild;
    if (!target) return;
    if (typeof IntersectionObserver !== 'function') {
      this.setAttribute('in-view', '');
      return;
    }
    this.#observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this.setAttribute('in-view', '');
        this.#observer?.disconnect();
        this.#observer = null;
      },
      { threshold: this.threshold }
    );
    this.#observer.observe(target);
  }
}

if (!customElements.get('pf-tile')) customElements.define('pf-tile', PfTile);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tile': PfTile;
  }
}
