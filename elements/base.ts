/**
 * The base for the site's Lit elements (`pf-*`).
 *
 * Light DOM, like ATUI: the elements render plain, semantic HTML styled by the site's CSS
 * variables (`/tokens.css`) and `elements/styles.ts` (installed once), so the same markup reads well with or
 * without the theme and is easy to restyle. Elements are client-only: import them in the browser.
 * @module elements/base
 */
import { LitElement, ReactiveElement } from 'lit';
import { cssEasing, duration, easing } from '../lib/tokens/motion';
import { installStyles } from './styles';
import { playSound } from '../lib/audio';

/** True when the reader asks for less motion. */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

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
 * The base for elements that enhance server-rendered HTML instead of rendering it: the page's
 * markup inside the tag works and is styled before any JavaScript, and the element only adds
 * behaviour once it loads. Reactive properties, no template, light DOM. Their styles live in the
 * site's stylesheet, so they apply on first paint.
 */
export class PfEnhancer extends ReactiveElement {
  protected override createRenderRoot(): HTMLElement {
    return this;
  }
}

/** Reads a theme CSS variable from an element ("" when unset). */
export const cssVar = (el: Element, name: string): string =>
  typeof getComputedStyle === 'function' ? getComputedStyle(el).getPropertyValue(name).trim() : '';

/**
 * Plays a theme sound for an element: `sound` if given, else the sound named by the theme variable
 * (`--audio-primary-button`, `--audio-secondary-button`...). Silent unless `--audio-enabled` is "true".
 */
export function playThemeSound(el: Element, variable: string, sound?: string): void {
  const name = sound || cssVar(el, variable) || 'click';
  playSound(name, cssVar(el, '--audio-volume') || 1, cssVar(el, '--audio-enabled') === 'true');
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
