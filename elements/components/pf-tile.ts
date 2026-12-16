import { css, html } from 'lit';
import { PfComponent } from './component';

/**
 * The entrance, for the tile's own markup: shadow DOM can't reach past its slot's direct
 * children, so the element installs these rules once in the document (or the shadow root it is
 * in). They exist only once the element is defined, so without JavaScript nothing is left zoomed
 * or hidden.
 */
export const TILE_ENTRANCE_CSS = `
.pf-tile__zoom {
  transition: scale 4s var(--ease-out-expo, cubic-bezier(0.16, 1, 0.3, 1));
}
pf-tile:not([in-view]) .pf-tile__zoom {
  scale: 1.3;
  transition: none;
}
.pf-tile__enter {
  transition:
    opacity var(--duration-slow, 0.6s) var(--ease-out-cubic, ease-out),
    translate var(--duration-slow, 0.6s) var(--ease-out-cubic, ease-out);
}
pf-tile:not([in-view]) .pf-tile__enter {
  opacity: 0;
  translate: -1rem 0;
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  pf-tile:not([in-view]) :is(.pf-tile__zoom, .pf-tile__enter) {
    scale: none;
    opacity: 1;
    translate: none;
  }
}
`;

const installed = new WeakSet<Document | ShadowRoot>();

/** Adds the entrance rules to `root` once. */
function installEntrance(root: Node): void {
  // By node type, not instanceof: a document from another window has its own classes.
  const isDocument = root.nodeType === Node.DOCUMENT_NODE;
  if (!isDocument && !(root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in root)) return;
  const target = root as Document | ShadowRoot;
  if (installed.has(target)) return;
  installed.add(target);
  if (typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype && 'adoptedStyleSheets' in target) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(TILE_ENTRANCE_CSS);
    target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
    return;
  }
  const style = document.createElement('style');
  style.dataset.pfTile = '';
  style.textContent = TILE_ENTRANCE_CSS;
  (isDocument ? (target as Document).head : target).append(style);
}

/**
 * @category Display
 * @description Plays a tile's entrance once it has scrolled into view, self-contained. The tile
 * is the page's (any markup and look: the theme's tile variants stay in the app); the element
 * watches it and marks itself `in-view` once, and its entrance rules move the tile's
 * `.pf-tile__zoom` (the image settles from a zoom) and `.pf-tile__enter` (slides in). The element
 * is `display: contents`, so it doesn't change a grid's layout. Reduced motion shows the tile
 * settled.
 * @slot - One tile, usually a link.
 * @prop threshold - How much of the tile must be visible, 0–1 (default 0.5).
 * @prop inView - Set once the tile has been in view (`in-view`, reflected).
 * @event pf-in-view - Once, when the tile comes into view. Doesn't bubble.
 */
export class PfTile extends PfComponent {
  static override properties = {
    threshold: { type: Number },
    inView: { type: Boolean, reflect: true, attribute: 'in-view' },
  };
  declare threshold: number;
  declare inView: boolean;

  static override styles = css`
    :host {
      display: contents;
    }
  `;

  #observer: IntersectionObserver | null = null;
  #target: Element | null = null;

  constructor() {
    super();
    this.threshold = 0.5;
    this.inView = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    installEntrance(this.getRootNode());
    this.#observe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stop();
  }

  /** The tile may not exist yet in connectedCallback (while the HTML is parsed). */
  protected override firstUpdated(): void {
    this.#observe();
  }

  protected override render() {
    return html`<slot @slotchange=${this.#observe}></slot>`;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has('threshold') && this.#observer) {
      this.#stop();
      this.#observe();
    }
  }

  /** Watches the tile: its first child, since the element itself has no box. */
  #observe = (): void => {
    if (this.inView || !this.isConnected) return;
    const target = this.firstElementChild;
    if (!target) return; // children may arrive after it connects; slotchange calls again
    if (target === this.#target && this.#observer) return;
    this.#stop();
    if (typeof IntersectionObserver !== 'function') {
      this.#show();
      return;
    }
    this.#target = target;
    this.#observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) this.#show();
      },
      { threshold: this.threshold }
    );
    this.#observer.observe(target);
  };

  #show(): void {
    this.#stop();
    if (this.inView) return;
    this.inView = true;
    this.dispatchEvent(new CustomEvent('pf-in-view'));
  }

  #stop(): void {
    this.#observer?.disconnect();
    this.#observer = null;
    this.#target = null;
  }
}

if (!customElements.get('pf-tile')) customElements.define('pf-tile', PfTile);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tile': PfTile;
  }
}
