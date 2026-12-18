import { css, html, nothing, svg } from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { PfComponent } from './component';
import { getIcon, ICON_REGISTERED_EVENT } from './icons';

const PRESETS: Record<string, number> = { xs: 24, sm: 48, md: 64, lg: 72 };

/**
 * @category Decoration
 * @description An icon from the registry (`icons.ts`: `registerIcon`, `registerIcons`, `BASE_ICONS`),
 * drawn as inline SVG in the text colour, self-contained. An icon registered after it asked still
 * arrives. Decoration unless it has a `label`, which makes it an image with that name.
 * @prop name - The registered icon's name.
 * @prop size - A number (px, default 16), a CSS length (`1.5rem`), or `xs` (24), `sm` (48), `md` (64), `lg` (72).
 * @prop label - Names the icon for screen readers; without one it's hidden from them.
 * @csspart svg
 */
export class PfIcon extends PfComponent {
  static override properties = {
    name: { type: String, reflect: true },
    size: { type: String },
    label: { type: String },
  };
  declare name: string;
  declare size: string | number;
  declare label: string | undefined;

  static override styles = css`
    :host { display: inline-flex; flex: none; line-height: 0; vertical-align: middle; }
    svg { display: block; }
  `;

  #waiting = false;

  constructor() {
    super();
    this.name = '';
    this.size = 16;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stopWaiting();
  }

  #onRegistered = (event: Event) => {
    if ((event as CustomEvent<string>).detail !== this.name) return;
    this.#stopWaiting();
    this.requestUpdate();
  };

  #stopWaiting(): void {
    if (!this.#waiting) return;
    window.removeEventListener(ICON_REGISTERED_EVENT, this.#onRegistered);
    this.#waiting = false;
  }

  /** The size as a CSS length. */
  get length(): string {
    const value = String(this.size ?? 16).trim();
    if (value in PRESETS) return `${PRESETS[value]}px`;
    return /^\d+(\.\d+)?$/.test(value) ? `${value}px` : value || '16px';
  }

  protected override updated(): void {
    if (this.name && !getIcon(this.name)) {
      if (!this.#waiting) {
        window.addEventListener(ICON_REGISTERED_EVENT, this.#onRegistered);
        this.#waiting = true;
      }
    } else {
      this.#stopWaiting();
    }
  }

  protected override render() {
    const icon = this.name ? getIcon(this.name) : undefined;
    if (!icon) return nothing;
    const size = this.length;
    return html`<svg part="svg" viewBox=${icon.viewBox} style="width:${size};height:${size}" fill="currentColor"
      role=${this.label ? 'img' : nothing} aria-label=${this.label || nothing} aria-hidden=${this.label ? nothing : 'true'}
      focusable="false">${svg`${unsafeSVG(icon.body)}`}</svg>`;
  }
}

if (!customElements.get('pf-icon')) customElements.define('pf-icon', PfIcon);

declare global {
  interface HTMLElementTagNameMap {
    'pf-icon': PfIcon;
  }
}
