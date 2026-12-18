import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { HEADING_SIZES, headingLevel, renderHeading, type PfHeadingLevel } from './heading';

/**
 * @category Layout
 * @description A card: a surface with a header (title, subtitle, icons, actions), content and a
 * footer, and optional media on top. With `href` the title is a link and a click anywhere else on the
 * card follows it, so the card has one link named by its title, and the page's links and buttons in
 * it keep working. In a card of bounded height, `overflow-content` scrolls the content between a pinned
 * header and footer. Parts that are empty aren't shown. For a card that is markup only (a whole
 * link styled as a card, server HTML), the `pf-card` CSS classes stay.
 * @prop cardTitle - The title (`card-title`).
 * @prop subtitle - A line below the title.
 * @prop content - Text content, before the default slot's.
 * @prop titleSize - The title's heading level and size, `h1`…`h6` (`title-size`, default `h4`).
 * @prop href - Makes the title a link, followed by a click anywhere on the card.
 * @prop overflowContent - The content scrolls inside the card (`overflow-content`).
 * @prop headerScrolls, footerScrolls - The header or footer scrolls away with the content instead of staying pinned (`header-scrolls`, `footer-scrolls`).
 * @prop flush - No padding around the content.
 * @prop shadow - `none` (default), `sm` or `lg`.
 * @prop variant - `filled` (default) or `outline` (a border, no fill).
 * @slot media - An image or video above the header, edge to edge.
 * @slot card-header - Before the title (an icon).
 * @slot card-header-actions - After the title, at the end of the header.
 * @slot - The content.
 * @slot card-footer - Below the content.
 * @csspart card, media, header, title, subtitle, content, footer, link
 * @cssprop --pf-card-bg, --pf-card-media-ratio
 */
export class PfCard extends PfComponent {
  static override properties = {
    cardTitle: { type: String, attribute: 'card-title' },
    subtitle: { type: String },
    content: { type: String },
    titleSize: { type: String, attribute: 'title-size' },
    href: { type: String },
    overflowContent: { type: Boolean, attribute: 'overflow-content', reflect: true },
    headerScrolls: { type: Boolean, attribute: 'header-scrolls', reflect: true },
    footerScrolls: { type: Boolean, attribute: 'footer-scrolls', reflect: true },
    flush: { type: Boolean, reflect: true },
    shadow: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    _filled: { state: true },
  };
  declare cardTitle: string | undefined;
  declare subtitle: string | undefined;
  declare content: string | undefined;
  declare titleSize: PfHeadingLevel;
  declare href: string | undefined;
  declare overflowContent: boolean;
  declare headerScrolls: boolean;
  declare footerScrolls: boolean;
  declare flush: boolean;
  declare shadow: 'none' | 'sm' | 'lg';
  declare variant: 'filled' | 'outline';
  /** Which named slots have content. */
  declare _filled: Set<string>;

  static override styles = css`
    :host {
      --_bg: var(--pf-card-bg, var(--token-card-background, var(--surface1, var(--body-background-color, Canvas))));
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: flex;
      min-height: 0;
    }
    :host([hidden]) { display: none; }
    .card {
      background: var(--_bg);
      border: 1px solid var(--token-card-border, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent));
      border-radius: var(--token-card-radius, 0.75rem);
      box-sizing: border-box;
      display: flex;
      flex: 1;
      flex-direction: column;
      max-height: inherit;
      min-width: 0;
      overflow: auto;
      position: relative;
    }
    :host([variant='outline']) .card { --_bg: transparent; }
    :host([shadow='sm']) .card { box-shadow: var(--token-shadow-1, 0 1px 3px rgb(0 0 0 / 0.1)); }
    :host([shadow='lg']) .card { box-shadow: var(--token-shadow-3, 0 10px 30px rgb(0 0 0 / 0.15)); }
    :host([overflow-content]) .card { overflow: hidden; }
    .media ::slotted(*) { aspect-ratio: var(--pf-card-media-ratio, 16 / 9); display: block; object-fit: cover; width: 100%; }
    .header {
      align-items: center;
      background: var(--_bg);
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 0.75rem;
      justify-content: space-between;
      padding: 1rem 1rem 0.5rem;
      position: sticky;
      top: 0;
    }
    :host([header-scrolls]) .header { position: static; }
    .heading { display: flex; flex: 1; flex-direction: column; gap: 0.125rem; min-width: 0; overflow-wrap: anywhere; }
    .title { font-size: var(--_title-size); font-weight: 600; line-height: 1.3; margin: 0; }
    .subtitle { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.875rem; margin: 0; }
    .content { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0.5rem; line-height: 1.5; min-height: 0; padding: 0.5rem 1rem 1rem; }
    .header[hidden] + .content { padding-top: 1rem; }
    :host([flush]) .content { padding: 0; }
    :host([overflow-content]) .content { overflow-y: auto; }
    .footer {
      align-items: center;
      background: color-mix(in srgb, var(--_bg) 85%, transparent);
      backdrop-filter: blur(6px);
      border-top: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 10%, transparent);
      bottom: 0;
      display: flex;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      position: sticky;
    }
    :host([footer-scrolls]) .footer { position: static; }
    [hidden] { display: none !important; }
    .link { color: inherit; text-decoration: none; }
    .link:focus-visible { outline: none; }
    :host([href]) .card { cursor: pointer; }
    :host([href]) .card:hover { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .card:has(.link:focus-visible) { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
  `;

  constructor() {
    super();
    this.titleSize = 'h4';
    this.overflowContent = false;
    this.headerScrolls = false;
    this.footerScrolls = false;
    this.flush = false;
    this.shadow = 'none';
    this.variant = 'filled';
    this._filled = new Set();
  }

  /**
   * A click anywhere on a card with `href` follows its title link, unless it lands on something
   * interactive of its own or ends a text selection. The title stays the one link screen readers
   * and Tab reach, and the page's links and buttons anywhere in the card keep working.
   */
  #onClick = (event: MouseEvent): void => {
    if (!this.href || event.defaultPrevented || event.button !== 0) return;
    const path = event.composedPath();
    const link = this.renderRoot.querySelector<HTMLAnchorElement>('.link');
    if (!link || path.includes(link)) return;
    const interactive = path.some((n) => n instanceof HTMLElement && n !== this &&
      n.matches('a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable], pf-button, [role="button"], [role="link"]'));
    if (interactive || (getSelection()?.toString() ?? '') !== '') return;
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true,
      ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey, altKey: event.altKey }));
  };

  #onSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    const next = new Set(this._filled);
    if (slot.assignedNodes({ flatten: true }).some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent?.trim())) next.add(slot.name);
    else next.delete(slot.name);
    this._filled = next;
  };

  protected override render() {
    const level = headingLevel(this.titleSize, 'h4');
    const has = (name: string) => this._filled.has(name);
    const titleText = this.href
      ? html`<a class="link" part="link" href=${this.href}>${this.cardTitle}</a>`
      : this.cardTitle;
    const showHeader = !!(this.cardTitle || this.subtitle || has('card-header') || has('card-header-actions'));
    return html`<div class="card" part="card" style=${`--_title-size:${HEADING_SIZES[level]}`} @click=${this.#onClick}
      ><div class="media" part="media" ?hidden=${!has('media')}><slot name="media" @slotchange=${this.#onSlotChange}></slot></div
      ><div class="header" part="header" data-name="card-header" ?hidden=${!showHeader}
        ><slot name="card-header" @slotchange=${this.#onSlotChange}></slot>${this.cardTitle || this.subtitle
          ? html`<div class="heading">${this.cardTitle ? renderHeading(level, 'title', 'card-title', titleText) : nothing}${this.subtitle
              ? html`<p class="subtitle" part="subtitle" data-name="card-subtitle">${this.subtitle}</p>`
              : nothing}</div>`
          : nothing}<slot name="card-header-actions" @slotchange=${this.#onSlotChange}></slot></div
      ><div class="content" part="content" data-name="card-content">${this.content ?? nothing}<slot></slot></div
      ><div class="footer" part="footer" data-name="card-footer" ?hidden=${!has('card-footer')}
        ><slot name="card-footer" @slotchange=${this.#onSlotChange}></slot></div></div>`;
  }
}

if (!customElements.get('pf-card')) customElements.define('pf-card', PfCard);

declare global {
  interface HTMLElementTagNameMap {
    'pf-card': PfCard;
  }
}
