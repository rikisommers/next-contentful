import { html, nothing } from 'lit';
import { PfBlockElement, highlightParts } from '../base';
import type { HeroBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description The opening headline of a page: an eyebrow, a title with an optional highlighted
 * word (`__word__`), a line of text and an optional background image. The title's words rise in
 * one after another.
 */
export class PfHero extends PfBlockElement<HeroBlock> {
  protected override revealTargets(): Element[] {
    return [...this.querySelectorAll('.pf-hero__word, .pf-hero__content')];
  }

  override render() {
    const b = this.block;
    if (!b?.title) return nothing;
    const words = highlightParts(b.title).flatMap((part) =>
      part.text.split(/(\s+)/).filter(Boolean).map((w) => ({ w, highlight: part.highlight }))
    );
    return html`<header class="pf-hero">
      ${b.image ? html`<img class="pf-hero__image" src=${b.image.url} alt=${b.image.description ?? ''} loading="eager" />` : nothing}
      ${b.tag ? html`<p class="pf-hero__eyebrow">${b.tag}</p>` : nothing}
      <h2 class="pf-hero__title">
        ${words.map(({ w, highlight }) =>
          /^\s+$/.test(w) ? w : html`<span class="pf-hero__word ${highlight ? 'pf-hero__word--highlight' : ''}">${w}</span>`
        )}
      </h2>
      ${b.content ? html`<p class="pf-hero__content">${b.content}</p>` : nothing}
    </header>`;
  }
}
if (!customElements.get('pf-hero')) customElements.define('pf-hero', PfHero);
