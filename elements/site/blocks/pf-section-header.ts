import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { HeaderBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description Opens a section: a short eyebrow and a statement of what was done or found.
 */
export class PfSectionHeader extends PfBlockElement<HeaderBlock> {
  override render() {
    const b = this.block;
    if (!b?.content) return nothing;
    return html`<div class="pf-section-header">
      ${b.title ? html`<p class="pf-section-header__eyebrow">${b.title}</p>` : nothing}
      <h3 class="pf-section-header__statement">${b.content}</h3>
    </div>`;
  }
}
if (!customElements.get('pf-section-header')) customElements.define('pf-section-header', PfSectionHeader);
