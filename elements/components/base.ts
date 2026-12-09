/**
 * The bases for the component library's elements (`pf-*` controls).
 *
 * The library depends only on `lit`: no app code, no framework. Components follow ATUI's
 * principles: an element owns its markup and all its behaviour (`PfComponent` in `component.ts`,
 * shadow DOM with named slots for the page's content), and the page only places the tags. Older elements still
 * enhance markup already in the page (`PfEnhancer`) and are being converted. Settings come from
 * attributes and from the theme's CSS variables. Contract per element: elements/components/README.md.
 * @module elements/components/base
 */
// From Lit's own reactive base, not the `lit` index: enhancers then don't load the template renderer.
import { ReactiveElement } from '@lit/reactive-element';

export { cssVar, prefersReducedMotion } from './env';

/**
 * The base for elements that enhance server-rendered HTML instead of rendering it: the page's
 * markup inside the tag works and is styled before any JavaScript, and the element only adds
 * behaviour once it loads. Reactive properties, no template, light DOM. Their styles live in the
 * component CSS files, so they apply on first paint.
 */
export class PfEnhancer extends ReactiveElement {
  protected override createRenderRoot(): HTMLElement {
    return this;
  }
}


/** Whether `node` is inside `container`, following slots and shadow roots (the flat tree). */
export function composedContains(container: Node | null | undefined, node: Node | null | undefined): boolean {
  let current: Node | null | undefined = node;
  while (current) {
    if (current === container) return true;
    current = slotOf(current) ?? current.parentNode ?? (current instanceof ShadowRoot ? current.host : null);
  }
  return false;
}

/** The nearest element matching `selector` around `node`, following slots and shadow roots (the flat tree). */
export function composedClosest(node: Node | null | undefined, selector: string): Element | null {
  let current: Node | null | undefined = node;
  while (current) {
    if (current instanceof Element && current.matches(selector)) return current;
    current = slotOf(current) ?? current.parentNode ?? (current instanceof ShadowRoot ? current.host : null);
  }
  return null;
}

/** The slot a node is shown in, if its parent has a shadow root (`assignedSlot`, worked out where it is missing). */
function slotOf(node: Node): HTMLSlotElement | null {
  const assigned = (node as Element).assignedSlot;
  if (assigned !== undefined) return assigned;
  const root = node.parentElement?.shadowRoot;
  if (!root) return null;
  const name = node instanceof Element ? (node.getAttribute('slot') ?? '') : '';
  return [...root.querySelectorAll('slot')].find((slot) => (slot.getAttribute('name') ?? '') === name) ?? null;
}

/** The focused element, looking inside shadow roots. */
export function deepActiveElement(doc: Document = document): Element | null {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/**
 * Installs page-wide rules a shadow root can't reach (the resize cursor on `<html>`), once per
 * document, as a `<style data-pf="<id>">` in the head.
 */
export function installGlobalStyles(doc: Document, id: string, css: string): void {
  if (doc.head.querySelector(`style[data-pf="${id}"]`)) return;
  const style = doc.createElement('style');
  style.dataset.pf = id;
  style.textContent = css;
  doc.head.append(style);
}

/** While a handle is dragged, the whole page shows the resize cursor and selects no text. */
export const RESIZING_CSS = `:root[data-pf-resizing]{user-select:none}
:root[data-pf-resizing="x"],:root[data-pf-resizing="x"] *{cursor:col-resize!important}
:root[data-pf-resizing="y"],:root[data-pf-resizing="y"] *{cursor:row-resize!important}`;
