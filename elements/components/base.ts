/**
 * The base for the component library's elements (`pf-*` controls).
 *
 * The library depends only on `lit`: no app code, no framework. Each element enhances markup
 * that is already in the page (server-rendered by the app, or written by hand): the markup works
 * and is styled by the component's CSS before any JavaScript, and the element only adds
 * behaviour. Settings come from attributes and from the theme's CSS variables. Contract per
 * element: elements/components/README.md.
 * @module elements/components/base
 */
import { ReactiveElement } from 'lit';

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
