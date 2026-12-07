import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { CodeBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description A code sample with an optional caption. No highlighting yet, to stay small.
 */
export class PfCode extends PfBlockElement<CodeBlock> {
  override render() {
    const b = this.block;
    if (!b?.code) return nothing;
    return html`<figure class="pf-code">
      <pre><code class=${b.language ? `language-${b.language}` : nothing}>${b.code}</code></pre>
      ${b.title ? html`<figcaption>${b.title}</figcaption>` : nothing}
    </figure>`;
  }
}
if (!customElements.get('pf-code')) customElements.define('pf-code', PfCode);
