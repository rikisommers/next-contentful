import { css, html, nothing, svg } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { srcDest } from './messages/src-dest';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...srcDest };

export type PfSrcDestAlign = 'left' | 'center';

const BOTH = svg`<path d="M3 6h26M24 1l5 5-5 5M29 14H3M8 9l-5 5 5 5"/>`;
const ONE = svg`<path d="M3 10h26M24 5l5 5-5 5"/>`;

/**
 * @category Utilities
 * @description A source and a destination side by side, with arrows between them: a connection, a
 * transfer, a route. Each end has an optional title, text and subtitle. The arrows are an image
 * named "to and from" (or "to", with `one-way`), so the row reads in order.
 * @prop srcTitle, srcText, srcSubtitle - The source (`src-title`, `src-text`, `src-subtitle`).
 * @prop destTitle, destText, destSubtitle - The destination (`dest-title`, `dest-text`, `dest-subtitle`).
 * @prop align - `left` (default) or `center`.
 * @prop oneWay - One arrow, from source to destination (`one-way`).
 * @prop arrowsLabel - Names the arrows (`arrows-label`; default "to and from", or "to" with `one-way`).
 * @csspart row, src-title, src, dest, dest-title, arrows
 */
export class PfSrcDest extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    srcTitle: { type: String, attribute: 'src-title' },
    srcText: { type: String, attribute: 'src-text' },
    srcSubtitle: { type: String, attribute: 'src-subtitle' },
    destTitle: { type: String, attribute: 'dest-title' },
    destText: { type: String, attribute: 'dest-text' },
    destSubtitle: { type: String, attribute: 'dest-subtitle' },
    align: { type: String, reflect: true },
    oneWay: { type: Boolean, attribute: 'one-way', reflect: true },
    arrowsLabel: { type: String, attribute: 'arrows-label' },
  };
  declare srcTitle: string | undefined;
  declare srcText: string | undefined;
  declare srcSubtitle: string | undefined;
  declare destTitle: string | undefined;
  declare destText: string | undefined;
  declare destSubtitle: string | undefined;
  declare align: PfSrcDestAlign;
  declare oneWay: boolean;
  declare arrowsLabel: string | undefined;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; }
    :host([hidden]) { display: none; }
    .row { align-items: center; display: flex; flex-wrap: wrap; gap: 1rem; }
    :host([align='center']) .row { justify-content: center; }
    .title { font-size: 1.125rem; font-weight: 600; }
    .end { display: flex; flex-direction: column; gap: 0.125rem; min-width: 0; }
    .dest { text-align: right; }
    .text { font-weight: 500; }
    .subtitle { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.875rem; }
    .arrows { color: var(--token-text-muted, color-mix(in srgb, currentColor 55%, transparent)); display: flex; flex: none; }
    .arrows svg { fill: none; height: 1.25rem; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.75; width: 2rem; }
  `;

  constructor() {
    super();
    this.align = 'left';
    this.oneWay = false;
  }

  #end(side: 'src' | 'dest', text: string | undefined, subtitle: string | undefined) {
    if (!text && !subtitle) return nothing;
    return html`<span class="end ${side}" part=${side}>
      ${text ? html`<span class="text" data-name=${`${side}-text`}>${text}</span>` : nothing}
      ${subtitle ? html`<span class="subtitle" data-name=${`${side}-subtitle`}>${subtitle}</span>` : nothing}
    </span>`;
  }

  protected override render() {
    const label = this.arrowsLabel ?? (this.oneWay ? this.#i18n.t.arrowsTo : this.#i18n.t.arrowsBoth);
    return html`<div class="row" part="row">
      ${this.srcTitle ? html`<span class="title" part="src-title" data-name="src-title">${this.srcTitle}</span>` : nothing}
      ${this.#end('src', this.srcText, this.srcSubtitle)}
      <span class="arrows" part="arrows" role="img" aria-label=${label}><svg viewBox="0 0 32 20" aria-hidden="true">${this.oneWay ? ONE : BOTH}</svg></span>
      ${this.#end('dest', this.destText, this.destSubtitle)}
      ${this.destTitle ? html`<span class="title" part="dest-title" data-name="dest-title">${this.destTitle}</span>` : nothing}
    </div>`;
  }
}

if (!customElements.get('pf-src-dest')) customElements.define('pf-src-dest', PfSrcDest);

declare global {
  interface HTMLElementTagNameMap {
    'pf-src-dest': PfSrcDest;
  }
}
