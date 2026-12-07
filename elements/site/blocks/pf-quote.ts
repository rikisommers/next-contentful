import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { QuoteBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description A quotation with who said it and their role.
 */
export class PfQuote extends PfBlockElement<QuoteBlock> {
  override render() {
    const b = this.block;
    if (!b?.content) return nothing;
    return html`<figure class="pf-quote">
      <blockquote>${b.content}</blockquote>
      ${b.author ? html`<figcaption>${b.author}${b.title ? html`<span>, ${b.title}</span>` : nothing}</figcaption>` : nothing}
    </figure>`;
  }
}
if (!customElements.get('pf-quote')) customElements.define('pf-quote', PfQuote);
