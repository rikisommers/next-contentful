import { html, nothing } from 'lit';
import { PfBlockElement } from '../base';
import type { ArticlesBlock } from '../../../lib/blocks/types';

/**
 * @category Blocks
 * @description Cards linking to case studies, as image tiles (`grid`) or a text list (`list`).
 * Cards rise in one by one.
 * @prop base - Origin for the links, e.g. `https://example.com`, when shown outside the site.
 */
export class PfCaseStudies extends PfBlockElement<ArticlesBlock> {
  static override properties = { ...PfBlockElement.properties, base: { type: String } };
  declare base: string | undefined;

  protected override revealTargets(): Element[] {
    return [...this.querySelectorAll('.pf-case-studies__card')];
  }

  override render() {
    const b = this.block;
    if (!b?.articles?.length) return nothing;
    const base = this.base?.replace(/\/$/, '') ?? '';
    return html`<ul class="pf-case-studies pf-case-studies--${b.display}" role="list">
      ${b.articles.map(
        (a) => html`<li>
          <a class="pf-case-studies__card" href=${`${base}/articles/${a.slug}`}>
            ${b.display === 'grid' && a.img?.url
              ? html`<img src=${`${a.img.url}?w=640&fm=webp&q=70`} alt="" loading="lazy" width="640" height="400" />`
              : nothing}
            <span class="pf-case-studies__title">${a.title ?? a.slug}</span>
            ${a.subtitle ? html`<span class="pf-case-studies__subtitle">${a.subtitle}</span>` : nothing}
          </a>
        </li>`
      )}
    </ul>`;
  }
}
if (!customElements.get('pf-case-studies')) customElements.define('pf-case-studies', PfCaseStudies);
