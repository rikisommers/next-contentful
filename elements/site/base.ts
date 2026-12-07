/**
 * The base for the site's block elements (`pf-hero`, `pf-article`... and `pf-page`), which render
 * the A2UI catalog blocks with Lit templates where nothing is server-rendered.
 *
 * Unlike the component library (elements/components), this part is tied to the site: it renders
 * the site's plain block data (lib/blocks/types.ts) and may import the app's modules. Light DOM,
 * like ATUI: plain, semantic HTML styled by the theme's CSS variables (`/tokens.css`) and
 * `styles.ts` (installed once). Client-only.
 * @module elements/site/base
 */
import { LitElement } from 'lit';
import { prefersReducedMotion } from '../components/env';
import { cssEasing, duration, easing } from '../components/motion';
import { installStyles } from './styles';

export class PfElement extends LitElement {
  override connectedCallback(): void {
    installStyles(this.ownerDocument);
    super.connectedCallback();
  }

  /** Light DOM: page styles and tokens apply, and the markup stays in the document. */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }
}

/**
 * Fades and lifts targets in as they enter the viewport, with the site's named easing and
 * durations, staggered by `stagger` seconds. Does nothing for reduced motion or without
 * IntersectionObserver, so content is never left hidden. Returns a cleanup function.
 */
export function reveal(root: Element, targets: Element[], { stagger = 0.06, distance = 16 } = {}): () => void {
  if (prefersReducedMotion() || typeof IntersectionObserver !== 'function' || !targets.length) return () => {};
  for (const t of targets) t.setAttribute('data-pf-pending', '');
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      targets.forEach((t, i) => {
        t.removeAttribute('data-pf-pending');
        t.animate?.(
          [
            { opacity: 0, transform: `translateY(${distance}px)` },
            { opacity: 1, transform: 'none' },
          ],
          { duration: duration.slow * 1000, delay: i * stagger * 1000, easing: cssEasing(easing.outExpo), fill: 'backwards' }
        );
      });
    },
    { threshold: 0.15 }
  );
  observer.observe(root);
  return () => {
    observer.disconnect();
    for (const t of targets) t.removeAttribute('data-pf-pending');
  };
}

/** A block element: renders one plain block (lib/blocks/types.ts) and reveals itself on scroll. */
export abstract class PfBlockElement<T> extends PfElement {
  static override properties = { block: { attribute: false } };
  declare block: T | undefined;
  #cleanup: (() => void) | null = null;

  /** What to animate in; the element itself by default. */
  protected revealTargets(): Element[] {
    return [this];
  }

  protected override firstUpdated(): void {
    this.#cleanup = reveal(this, this.revealTargets());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#cleanup?.();
    this.#cleanup = null;
  }
}

/** Splits `__word__` highlights out of a title, as the site's hero does. */
export function highlightParts(text: string): { text: string; highlight: boolean }[] {
  return text
    .split(/(__[^_]+__)/g)
    .filter(Boolean)
    .map((part) => (part.startsWith('__') && part.endsWith('__') ? { text: part.slice(2, -2), highlight: true } : { text: part, highlight: false }));
}
