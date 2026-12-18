import { css, html } from 'lit';
import { PfComponent } from './component';

/**
 * @category Utilities
 * @description Text on one line, cut with an ellipsis when it doesn't fit, with room for an icon or
 * an image before or after it. Hovering cut text shows it whole. The text is the tag's content, so it
 * is in the server HTML and read whole by screen readers; only its look is cut. For a table cell, a
 * list row, a card's meta line.
 * @prop text - The text, when it isn't the tag's content (from script, or a `pf-table` column's value).
 * @prop fullText - What hovering shows when the text is cut (`full-text`; default the text itself).
 * @slot - The text.
 * @slot start - An icon or image before it.
 * @slot end - Icons or an image after it.
 * @csspart text
 * @cssprop --pf-truncate-gap - Space between the text and the icons (0.375rem).
 */
export class PfTruncate extends PfComponent {
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'text';
  static override properties = {
    fullText: { type: String, attribute: 'full-text' },
    text: { type: String },
  };
  declare fullText: string | undefined;
  declare text: string | undefined;

  static override styles = css`
    :host { align-items: center; display: inline-flex; gap: var(--pf-truncate-gap, 0.375rem); max-width: 100%; min-width: 0; vertical-align: middle; }
    :host([hidden]) { display: none; }
    .text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    ::slotted([slot='start']), ::slotted([slot='end']) { flex: none; }
    slot[name='end'] { align-items: center; display: inline-flex; gap: 0.25rem; }
  `;

  #onEnter = (event: MouseEvent): void => {
    const span = event.currentTarget as HTMLElement;
    const cut = span.scrollWidth > span.clientWidth;
    const own = (this.textContent ?? '').replace(/\s+/g, ' ').trim();
    const text = this.fullText ?? (own || this.text || '');
    if (cut) this.title = text;
    else if (this.title === text) this.removeAttribute('title');
  };

  protected override render() {
    return html`<slot name="start"></slot><span class="text" part="text" @mouseenter=${this.#onEnter}><slot>${this.text ?? ''}</slot></span><slot name="end"></slot>`;
  }
}

if (!customElements.get('pf-truncate')) customElements.define('pf-truncate', PfTruncate);

declare global {
  interface HTMLElementTagNameMap {
    'pf-truncate': PfTruncate;
  }
}
