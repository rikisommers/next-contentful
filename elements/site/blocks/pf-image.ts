import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { ImageBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description An image or looping video with a caption, at column or full width.
 */
export class PfImage extends PfBlockElement<ImageBlock> {
  override render() {
    const media = this.block?.image;
    if (!media) return nothing;
    const video = media.contentType?.startsWith('video/');
    return html`<figure class="pf-image ${this.block?.size === 'full' ? 'pf-image--full' : ''}">
      ${video
        ? html`<video src=${media.url} muted loop playsinline autoplay aria-label=${media.description ?? ''}></video>`
        : html`<img src=${media.url} alt=${media.description ?? ''} loading="lazy" width=${media.width ?? nothing} height=${media.height ?? nothing} />`}
      ${this.block?.title ? html`<figcaption>${this.block.title}</figcaption>` : nothing}
    </figure>`;
  }
}
if (!customElements.get('pf-image')) customElements.define('pf-image', PfImage);
