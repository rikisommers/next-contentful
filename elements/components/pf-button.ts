import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { playThemeSound } from './sound';
import { groupCorners, groupCornersReset } from './group-corners';

export type ButtonMode = 'button' | 'link';
export type ButtonNavigation = 'browser' | 'router';
export type ButtonVariant = 'default' | 'primary' | 'secondary' | 'transparent';
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Detail of `pf-navigate`: where a same-site link goes. */
export interface ButtonNavigateDetail {
  href: string;
  url: URL;
}

/**
 * @category Buttons
 * @description A button or a link styled as one. `mode` swaps the template:
 * `button` (default) renders a native `<button>` (an action), `link` a native `<a href>` (goes
 * somewhere). Plays the theme's click sound. `navigation` picks who follows a same-site link: the
 * browser (default, no framework needed) or the page's router, offered a cancelable `pf-navigate`.
 * Form-associated: `type="submit"` or `"reset"` acts on its form.
 * @slot - The label.
 * @slot icon - Before the label. Decorative.
 * @slot icon-after - After the label. Decorative.
 * @prop mode - `button` (default) or `link` (needs `href`).
 * @prop href - Where the link goes.
 * @prop target - The link's target.
 * @prop rel - The link's rel.
 * @prop navigation - Who follows a same-site link: `browser` (default; a normal page load) or
 *   `router` (fires `pf-navigate` first; if nothing cancels it, the browser follows the link).
 * @prop variant - `default`, `primary`, `secondary`, `transparent`.
 * @prop size - `sm`, `md` (default), `lg`.
 * @prop effect - `wipe`: a highlight rises behind the label on hover.
 * @prop type - The button's HTML type: `button` (default), `submit`, `reset`.
 * @prop disabled - Can't be used; a disabled link has no `href`.
 * @prop label - The accessible name, for an icon-only button.
 * @prop aria-expanded, aria-pressed, aria-haspopup, aria-current - Moved from the tag to the
 *   control (the tag has no role), so a toggling sidebar or dialog can set them on the tag.
 * @prop sound - A sound name for the host's player instead of the theme's primary button sound.
 * @event pf-navigate - With `navigation="router"`: a plain click on a same-site link; `detail.href`,
 *   `detail.url`. Cancel it to route without a page load. Bubbles.
 * @csspart control, icon, icon-after
 */
export class PfButton extends PfComponent {
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    mode: { type: String, reflect: true },
    href: { type: String },
    target: { type: String },
    rel: { type: String },
    navigation: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    effect: { type: String, reflect: true },
    type: { type: String },
    disabled: { type: Boolean, reflect: true },
    label: { type: String },
    sound: { type: String },
  };
  declare mode: ButtonMode;
  declare href: string | undefined;
  declare target: string | undefined;
  declare rel: string | undefined;
  declare navigation: ButtonNavigation;
  declare variant: ButtonVariant;
  declare size: ButtonSize;
  declare effect: 'wipe' | undefined;
  declare type: 'button' | 'submit' | 'reset';
  declare disabled: boolean;
  declare label: string | undefined;
  declare sound: string | undefined;

  static override styles = [css`
    :host { display: inline-flex; vertical-align: middle; }
    .control {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      box-sizing: border-box;
      width: 100%;
      padding: var(--token-button-py-md, 0.5rem) var(--token-button-px-md, 0.75rem);
      border: 0;
      ${groupCorners('var(--token-button-radius, 0.5rem)')}
      box-shadow: var(--pf-group-outline, none);
      background-color: var(--token-surface-foreground, var(--button-default-bg));
      color: var(--token-text-foreground, var(--button-default-text));
      font: inherit;
      font-size: 0.875rem;
      line-height: 1.25rem;
      text-decoration: none;
      text-transform: uppercase;
      cursor: pointer;
    }
    .control:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    :host([disabled]) .control { cursor: not-allowed; opacity: 0.5; }
    .icon, .icon-after { display: inline-flex; flex: none; align-items: center; }
    .icon[hidden], .icon-after[hidden] { display: none; }
    ::slotted(:is(svg, img)) { width: 1em; height: 1em; }

    :host([size='sm']) .control { padding: var(--token-button-py-sm, 0.25rem) var(--token-button-px-sm, 0.5rem); font-size: 0.75rem; line-height: 1rem; }
    :host([size='lg']) .control { padding: var(--token-button-py-lg, 0.75rem) var(--token-button-px-lg, 1rem); font-size: 1rem; line-height: 1.5rem; }

    :host([variant='primary']) .control { background-color: var(--token-button-primary-background, var(--button-primary-bg)); color: var(--token-button-foreground-inv, var(--button-primary-text)); }
    :host([variant='secondary']) .control { background-color: var(--token-surface-1, var(--button-secondary-bg)); color: var(--token-text-foreground, var(--button-secondary-text)); }
    :host([variant='transparent']) .control { background-color: transparent; color: var(--token-text-foreground, var(--text-color)); }

    /* Wipe: a highlight rises behind the label on hover, and the button gives a small bounce. */
    :host([effect='wipe']) .control {
      isolation: isolate;
      overflow: hidden;
      padding: 0.75rem;
      background-color: var(--token-surface-1, var(--surface1));
      color: var(--token-text-foreground, var(--text-color));
      font-size: 0.75rem;
      line-height: 1rem;
    }
    :host([effect='wipe'][variant='primary']) .control {
      background-color: var(--token-state-active-accent, var(--accent-pri));
      color: var(--token-color-brand-primary-foreground, var(--text-on-accent, var(--token-text-inv, var(--text-color-inv, var(--token-text-foreground, var(--text-color))))));
    }
    :host([effect='wipe'][variant='secondary']) .control {
      border: 1px solid var(--token-color-brand-primary, var(--accent-sec));
      background-color: transparent;
      color: var(--token-color-brand-primary, var(--accent-sec));
    }
    /* The label takes the highlight's colour as it rises. */
    :host([effect='wipe'][variant='secondary']) .control:hover {
      color: var(--token-text-inv, var(--text-color-inv, var(--token-surface-background, var(--body-background-color, Canvas))));
    }
    :host([effect='wipe']) .control::before {
      content: '';
      position: absolute;
      inset-inline: 0;
      top: 0.75rem;
      z-index: -1;
      height: 2rem;
      border-radius: 0;
      background-color: var(--token-color-brand-primary, var(--accent-sec));
      transform: translateY(100%);
      pointer-events: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([effect='wipe']) .control {
        transition: color var(--duration-slow, 0.6s) var(--ease-in-out-cubic, ease-in-out);
      }
      :host([effect='wipe']) .control::before {
        transition:
          transform var(--duration-slow, 0.6s) var(--ease-in-out-cubic, ease-in-out),
          border-radius var(--duration-slow, 0.6s) var(--ease-in-out-cubic, ease-in-out);
      }
      :host([effect='wipe']:not([disabled])) .control:hover::before {
        border-radius: 50%;
        transform: translateY(-10%) scale(1.8);
      }
      :host([effect='wipe']:not([disabled])) .control:hover {
        animation: bounce var(--duration-slow, 0.6s) var(--ease-in-back, ease-in);
      }
    }
    @keyframes bounce {
      33% { scale: 0.95; }
      66% { scale: 1.05; }
    }
  `, groupCornersReset];

  #internals: ElementInternals | undefined;

  /** ARIA state set on the tag (by the page, or a sidebar or dialog it toggles), moved to the control. */
  static readonly forwardedAria = ['aria-expanded', 'aria-pressed', 'aria-haspopup', 'aria-current'] as const;
  #aria = new Map<string, string>();

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...PfButton.forwardedAria];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (!(PfButton.forwardedAria as readonly string[]).includes(name)) {
      super.attributeChangedCallback(name, old, value);
      return;
    }
    if (value === null) return; // our own removal below
    this.#aria.set(name, value);
    this.removeAttribute(name); // the host has no role: the state belongs on the control
    this.requestUpdate();
  }

  constructor() {
    super();
    this.mode = 'button';
    this.navigation = 'browser';
    this.variant = 'default';
    this.size = 'md';
    this.type = 'button';
    this.disabled = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
    // On the host, so a disabled button's click never reaches the page's listeners (React's included).
    this.addEventListener('click', this.#onClick);
  }

  override focus(options?: FocusOptions): void {
    this.renderRoot?.querySelector<HTMLElement>('.control')?.focus(options);
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  #isLink(): boolean {
    return this.mode === 'link' && !!this.href;
  }

  #onClick = (event: MouseEvent): void => {
    if (this.disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    playThemeSound(this, '--audio-primary-button', this.sound);
    if (this.#isLink()) {
      if (this.navigation === 'router') this.#navigate(event);
    }
    else if (this.type === 'submit') this.#internals?.form?.requestSubmit();
    else if (this.type === 'reset') this.#internals?.form?.reset();
  };

  /** `navigation="router"`: a plain click on a same-site link is offered to the page's router first. */
  #navigate(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (this.target && this.target !== '_self') return;
    const url = new URL(this.href!, location.href);
    if (url.origin !== location.origin) return;
    const navigate = new CustomEvent<ButtonNavigateDetail>('pf-navigate', {
      detail: { href: url.pathname + url.search + url.hash, url },
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (!this.dispatchEvent(navigate)) event.preventDefault();
  }

  /** Icons came or went: show or hide their wrappers. */
  #slotChanged = (): void => {
    this.requestUpdate();
  };

  protected override render() {
    const content = html`
      <span class="icon" part="icon" aria-hidden="true" ?hidden=${!this.querySelector(':scope > [slot="icon"]')}><slot name="icon" @slotchange=${this.#slotChanged}></slot></span>
      <slot></slot>
      <span class="icon-after" part="icon-after" aria-hidden="true" ?hidden=${!this.querySelector(':scope > [slot="icon-after"]')}><slot name="icon-after" @slotchange=${this.#slotChanged}></slot></span>
    `;
    if (this.mode === 'link') {
      // A disabled link has no href: not focusable, goes nowhere.
      return html`<a class="control" part="control" href=${this.disabled ? nothing : this.href ?? nothing}
        target=${this.target ?? nothing} rel=${this.rel ?? nothing} aria-label=${this.label ?? nothing}
        aria-disabled=${this.disabled ? 'true' : nothing} role=${this.disabled ? 'link' : nothing}
        aria-current=${this.#aria.get('aria-current') ?? nothing}>${content}</a>`;
    }
    const aria = (name: string) => this.#aria.get(name) ?? nothing;
    return html`<button class="control" part="control" type="button" ?disabled=${this.disabled}
      aria-label=${this.label ?? nothing} aria-expanded=${aria('aria-expanded')} aria-pressed=${aria('aria-pressed')}
      aria-haspopup=${aria('aria-haspopup')}>${content}</button>`;
  }
}

if (!customElements.get('pf-button')) customElements.define('pf-button', PfButton);

declare global {
  interface HTMLElementTagNameMap {
    'pf-button': PfButton;
  }
}
