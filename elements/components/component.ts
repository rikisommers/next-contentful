/**
 * The base for self-contained components, apart from `base.ts` so the elements that only enhance
 * markup don't load Lit's template renderer.
 * @module elements/components/component
 */
import { LitElement } from 'lit';

/**
 * The base for self-contained components (ATUI's model): the element renders its own markup and
 * styles in its shadow root, and the page's content goes in through named slots, so a framework
 * that renders the children (React) never has its nodes moved.
 */
export class PfComponent extends LitElement {}
