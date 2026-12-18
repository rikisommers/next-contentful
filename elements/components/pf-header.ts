import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { HEADING_SIZES, headingLevel, renderHeading, type PfHeadingLevel } from './heading';

/**
 * @category Layout
 * @description A page or section header: an eyebrow, the title (with an icon and things before and
 * after it), a subtitle, and actions at the end of the title row that wrap below on narrow screens.
 * `size` sets the title's heading level and text size together; `level` sets the level alone, when
 * the outline needs a different one from the look.
 * @prop headerTitle - The title (`header-title`).
 * @prop subtitle - A line below the title.
 * @prop eyebrow - A short label above the title.
 * @prop size - `h1` (default) … `h6`: the title's level and size.
 * @prop level - The heading level only, over `size`'s.
 * @prop border - A rule below the header.
 * @prop flush - No padding.
 * @slot title-prefix - Before the title block (an avatar, a logo).
 * @slot icon - An icon inside the heading, before its text.
 * @slot title-suffix - After the title, on its row (a badge).
 * @slot custom-title - Your own title elements, instead of `header-title`.
 * @slot subtitle-content - Your own subtitle content, after `subtitle`.
 * @slot actions - At the end of the title row.
 * @csspart header, eyebrow, title, subtitle, actions
 */
export class PfHeader extends PfComponent {
  static override properties = {
    headerTitle: { type: String, attribute: 'header-title' },
    subtitle: { type: String },
    eyebrow: { type: String },
    size: { type: String, reflect: true },
    level: { type: String },
    border: { type: Boolean, reflect: true },
    flush: { type: Boolean, reflect: true },
  };
  declare headerTitle: string | undefined;
  declare subtitle: string | undefined;
  declare eyebrow: string | undefined;
  declare size: PfHeadingLevel;
  declare level: PfHeadingLevel | undefined;
  declare border: boolean;
  declare flush: boolean;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; }
    :host([hidden]) { display: none; }
    .header { align-items: center; display: flex; flex-wrap: wrap; gap: 1rem 2rem; justify-content: space-between; padding: 1rem; }
    :host([flush]) .header { padding: 0; }
    :host([border]) .header { border-bottom: 1px solid var(--token-border-muted, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent)); }
    :host([border][flush]) .header { padding-bottom: 1rem; }
    .lead { align-items: center; display: flex; flex: 1 1 20rem; gap: 0.75rem; min-width: 0; }
    .text { display: flex; flex: 1; flex-direction: column; gap: 0.375rem; min-width: 0; }
    .eyebrow { color: var(--token-state-active-accent, var(--accent-pri, inherit)); font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; margin: 0; text-transform: uppercase; }
    .row { align-items: center; display: flex; gap: 0.5rem; min-width: 0; }
    .title { align-items: center; display: flex; font-size: var(--_size); font-weight: 700; gap: 0.5rem; line-height: 1.15; margin: 0; min-width: 0; text-wrap: balance; }
    :host(:not([size='h1'])) .title { font-weight: 600; }
    .subtitle { color: var(--token-text-muted, var(--subtext-color, inherit)); margin: 0; max-width: 65ch; }
    .actions { align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem; }
  `;

  constructor() {
    super();
    this.size = 'h1';
    this.border = false;
    this.flush = false;
  }

  protected override render() {
    const size = headingLevel(this.size, 'h1');
    const level = headingLevel(this.level, size);
    return html`<div class="header" part="header" style=${`--_size:${HEADING_SIZES[size]}`}
      ><div class="lead"><slot name="title-prefix"></slot><div class="text"
        >${this.eyebrow ? html`<p class="eyebrow" part="eyebrow" data-name="header-eyebrow">${this.eyebrow}</p>` : nothing}<div class="row" data-name="header-title-wrapper"
          >${this.headerTitle ? renderHeading(level, 'title', 'header-title', html`<slot name="icon"></slot>${this.headerTitle}`) : nothing}<slot name="title-suffix"></slot></div
        ><slot name="custom-title"></slot>${this.subtitle
          ? html`<p class="subtitle" part="subtitle" data-name="header-subtitle">${this.subtitle}</p>`
          : nothing}<slot name="subtitle-content"></slot></div></div
      ><div class="actions" part="actions"><slot name="actions"></slot></div></div>`;
  }
}

if (!customElements.get('pf-header')) customElements.define('pf-header', PfHeader);

declare global {
  interface HTMLElementTagNameMap {
    'pf-header': PfHeader;
  }
}
