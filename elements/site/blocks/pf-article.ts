import { html, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { PfBlockElement } from '../base';
import { blocksToDoc, toHtml } from '../../../lib/article-content';
import type { ArticleBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description A passage of rich text. The text is converted to HTML by the same code as the RSS
 * feed (`lib/article-content.ts`), which escapes every value and allows only safe links.
 */
export class PfArticle extends PfBlockElement<ArticleBlock> {
  override render() {
    const b = this.block;
    if (!b) return nothing;
    const body = toHtml(blocksToDoc([b]));
    return body ? html`<div class="pf-article">${unsafeHTML(body)}</div>` : nothing;
  }
}
if (!customElements.get('pf-article')) customElements.define('pf-article', PfArticle);
