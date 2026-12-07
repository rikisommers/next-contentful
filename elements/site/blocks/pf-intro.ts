import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { IntroBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description Project facts (client, role, duration) as a definition list, with an overview.
 */
export class PfIntro extends PfBlockElement<IntroBlock> {
  override render() {
    const b = this.block;
    if (!b) return nothing;
    const facts = (
      [
        ['Client', b.client],
        ['Role', b.role],
        ['Duration', b.duration],
      ] as const
    ).filter(([, v]) => v);
    if (!facts.length && !b.overview) return nothing;
    return html`<section class="pf-intro">
      ${facts.length
        ? html`<dl class="pf-intro__facts">
            ${facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}
          </dl>`
        : nothing}
      ${b.overview ? html`<p class="pf-intro__overview">${b.overview}</p>` : nothing}
    </section>`;
  }
}
if (!customElements.get('pf-intro')) customElements.define('pf-intro', PfIntro);
