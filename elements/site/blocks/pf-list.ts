import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { ListBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description A list of short items. `results` shows each title large (numbers and outcomes),
 * `timeline` numbers the steps, `feature` and `content` are plain lists. Items rise in one by one.
 */
export class PfList extends PfBlockElement<ListBlock> {
  protected override revealTargets(): Element[] {
    return [...this.querySelectorAll('.pf-list__item')];
  }

  override render() {
    const b = this.block;
    if (!b?.items?.length) return nothing;
    const variant = b.listType ?? 'content';
    return html`<section class="pf-list pf-list--${variant}">
      ${b.title ? html`<h3 class="pf-list__title">${b.title}</h3>` : nothing}
      ${b.content ? html`<p class="pf-list__intro">${b.content}</p>` : nothing}
      <ol class="pf-list__items" role="list">
        ${b.items.map(
          (item, i) => html`<li class="pf-list__item">
            ${variant === 'timeline' ? html`<span class="pf-list__label">${item.number ?? i + 1}</span>` : nothing}
            ${item.title ? html`<strong class="pf-list__item-title">${item.title}</strong>` : nothing}
            ${item.content ? html`<span class="pf-list__item-content">${item.content}</span>` : nothing}
          </li>`
        )}
      </ol>
    </section>`;
  }
}
if (!customElements.get('pf-list')) customElements.define('pf-list', PfList);
