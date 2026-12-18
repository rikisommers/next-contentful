import { css, html } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common };

export type PfLoadingVariant = 'spinner' | 'dots' | 'typing' | 'wave';
export type PfLoadingType = 'default' | 'error' | 'secondary' | 'current';

const SHAPES: Record<Exclude<PfLoadingVariant, 'spinner'>, number[]> = {
  dots: [0, 250, 500],
  typing: [0, 250, 500],
  wave: [0, 100, 200, 300, 400],
};

/**
 * @category Feedback
 * @description Something is happening: a spinner, bouncing dots, a typing indicator or a wave, with
 * optional words beside it (the tag's content). A `role="status"` named "Loading" ("Typing" for the
 * typing indicator) unless `label` says otherwise. Under reduced motion it moves slowly. Placeholders
 * in the shape of the content are `pf-skeleton` elements.
 * @prop variant - `spinner` (default), `dots`, `typing` or `wave`.
 * @prop type - The colour: `default` (the accent), `error`, `secondary` (the text colour) or `current` (inherited).
 * @prop size - `sm`, `md` (default) or `lg`.
 * @prop label - The status's name, for screen readers.
 * @slot - Words shown beside the indicator.
 * @csspart indicator, shape
 * @cssprop --pf-loading-color - The indicator's colour, over `type`.
 */
export class PfLoading extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    variant: { type: String, reflect: true },
    type: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
  };
  declare variant: PfLoadingVariant;
  declare type: PfLoadingType;
  declare size: 'sm' | 'md' | 'lg';
  declare label: string | undefined;

  static override styles = css`
    :host {
      --_color: var(--token-state-active-accent, var(--accent-pri, currentColor));
      --_s: 1.5rem;
      align-items: center;
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: inline-flex;
      font-size: 1rem;
      gap: 0.5rem;
      vertical-align: middle;
    }
    :host([hidden]) { display: none; }
    :host([size='sm']) { --_s: 1rem; font-size: 0.875rem; }
    :host([size='lg']) { --_s: 3rem; font-size: 1.25rem; }
    :host([type='error']) { --_color: var(--token-feedback-error-accent, var(--pf-error-color, #dc2626)); }
    :host([type='secondary']) { --_color: var(--token-text-foreground, var(--text-color, currentColor)); }
    :host([type='current']) { --_color: currentColor; }
    .indicator { color: var(--pf-loading-color, var(--_color)); display: inline-flex; flex: none; }
    .spinner {
      animation: spin 0.8s linear infinite;
      border: max(1.5px, calc(var(--_s) / 12)) solid currentColor;
      border-inline-end-color: transparent;
      border-radius: 50%;
      box-sizing: border-box;
      height: var(--_s);
      width: var(--_s);
    }
    .shapes { align-items: center; gap: calc(var(--_s) / 6); height: var(--_s); }
    .shape { animation: var(--_anim) 1s ease-in-out infinite; background: currentColor; border-radius: 999px; height: calc(var(--_s) / 4); width: calc(var(--_s) / 4); }
    :host([variant='dots']) .shape { --_anim: bounce; }
    :host([variant='typing']) .shape { --_anim: fade; }
    :host([variant='wave']) .shape { --_anim: wave; height: calc(var(--_s) * 0.7); width: calc(var(--_s) / 6); }
    @keyframes spin { to { rotate: 1turn; } }
    @keyframes bounce { 0%, 80%, 100% { translate: 0 0; } 40% { translate: 0 -40%; } }
    @keyframes fade { 0%, 80%, 100% { opacity: 0.3; } 40% { opacity: 1; } }
    @keyframes wave { 0%, 100% { scale: 1 0.4; } 50% { scale: 1 1; } }
    @media (prefers-reduced-motion: reduce) {
      .spinner { animation-duration: 2.4s; }
      .shape { animation-duration: 3s; }
    }
  `;

  /** The name this element set, so one the page sets itself is left alone. */
  #ownLabel: string | null = null;

  constructor() {
    super();
    this.variant = 'spinner';
    this.type = 'default';
    this.size = 'md';
  }

  protected override render() {
    const variant = (['spinner', 'dots', 'typing', 'wave'] as const).includes(this.variant) ? this.variant : 'spinner';
    const name = this.label || (variant === 'typing' ? this.#i18n.t.typing : this.#i18n.t.loading);
    // The host is the status (an inner wrapper could drop out of the accessibility tree); the page's own role or name wins.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'status');
    const current = this.getAttribute('aria-label');
    if (current === null || current === this.#ownLabel) {
      this.setAttribute('aria-label', name);
      this.#ownLabel = name;
    }
    const indicator = variant === 'spinner'
      ? html`<span class="indicator spinner" part="indicator" data-name="loading-spinner"></span>`
      : html`<span class="indicator shapes" part="indicator" data-name=${`loading-${variant}`}>${SHAPES[variant].map(
          (delay) => html`<span class="shape" part="shape" data-name="loading-shape" style=${`animation-delay:${delay}ms`}></span>`,
        )}</span>`;
    return html`${indicator}<slot></slot>`;
  }
}

if (!customElements.get('pf-loading')) customElements.define('pf-loading', PfLoading);

declare global {
  interface HTMLElementTagNameMap {
    'pf-loading': PfLoading;
  }
}
