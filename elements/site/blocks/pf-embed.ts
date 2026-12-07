import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { EmbedBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description A link card for a video or prototype (YouTube, Vimeo, Figma, CodePen, Storybook).
 * A card rather than an iframe, because AI assistants' sandboxed views often block other sites'
 * frames. Only https URLs are shown.
 */
export class PfEmbed extends PfBlockElement<EmbedBlock> {
  override render() {
    const b = this.block;
    if (!b?.url || !b.url.startsWith('https://')) return nothing;
    const host = new URL(b.url).hostname.replace(/^www\./, '');
    return html`<a class="pf-embed" href=${b.url} target="_blank" rel="noopener noreferrer">
      <span class="pf-embed__title">${b.title || host}</span>
      <span class="pf-embed__host">${host}</span>
      ${b.caption ? html`<span class="pf-embed__caption">${b.caption}</span>` : nothing}
    </a>`;
  }
}
if (!customElements.get('pf-embed')) customElements.define('pf-embed', PfEmbed);
