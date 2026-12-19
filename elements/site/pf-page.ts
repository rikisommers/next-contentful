import { html, nothing, type TemplateResult } from 'lit';
import { PfElement } from './base';
import { applyMessages, type A2uiMessage, type Issue } from '../../lib/a2ui/surface';
import { blocksFromA2ui } from '../../lib/blocks/from-a2ui';
import type { ArticleSummary, BlockData } from '../../lib/blocks/types';
import './blocks/pf-hero';
import './blocks/pf-intro';
import './blocks/pf-section-header';
import './blocks/pf-article';
import './blocks/pf-image';
import './blocks/pf-quote';
import './blocks/pf-list';
import './blocks/pf-code';
import './blocks/pf-embed';
import './blocks/pf-case-studies';

/** One block as its element. Blocks the catalog can't produce render nothing. */
export function blockTemplate(block: BlockData, base: string | undefined): TemplateResult | typeof nothing {
  switch (block.type) {
    case 'hero':
      return html`<pf-hero .block=${block}></pf-hero>`;
    case 'intro':
      return html`<pf-intro .block=${block}></pf-intro>`;
    case 'header':
      return html`<pf-section-header .block=${block}></pf-section-header>`;
    case 'article':
      return html`<pf-article .block=${block}></pf-article>`;
    case 'image':
      return html`<pf-image .block=${block}></pf-image>`;
    case 'quote':
      return html`<pf-quote .block=${block}></pf-quote>`;
    case 'list':
      return html`<pf-list .block=${block}></pf-list>`;
    case 'code':
      return html`<pf-code .block=${block}></pf-code>`;
    case 'embed':
      return html`<pf-embed .block=${block}></pf-embed>`;
    case 'articles':
      return html`<pf-case-studies .block=${block} .base=${base}></pf-case-studies>`;
    default:
      return nothing;
  }
}

/**
 * Applies A2UI messages and turns the first surface into blocks through the site's grounding
 * (`lib/blocks/from-a2ui.ts`), collecting what was left out.
 */
export function answerBlocks(messages: A2uiMessage[], catalogId: string, articles: Record<string, ArticleSummary>): { blocks: BlockData[]; issues: Issue[] } {
  const issues: Issue[] = [];
  const surfaces = applyMessages(messages, issues);
  const surface = Object.values(surfaces)[0];
  const blocks = surface ? blocksFromA2ui(surface, { catalogId, articles }, issues) : [];
  return { blocks, issues };
}

/**
 * @category Renderers
 * @description Renders an A2UI answer with the site's blocks. Applies the messages (they can
 * arrive one at a time), then turns the surface into blocks through the same grounding adapter as
 * the site (`lib/blocks/from-a2ui.ts`): unknown case studies, non-Contentful images and non-https
 * links are left out and reported in an `pf-issues` event.
 * @prop messages - A2UI v1.0 messages for one surface.
 * @prop catalogId - This site's catalog id; components from other catalogs are skipped.
 * @prop articles - Listed case studies by slug: the only ones cards may link to.
 * @prop base - Origin for links when shown outside the site.
 * @event pf-issues - `detail` is the list of things left out, after each render.
 */
export class PfPage extends PfElement {
  static override properties = {
    messages: { attribute: false },
    catalogId: { attribute: 'catalog-id' },
    articles: { attribute: false },
    base: { type: String },
  };
  declare messages: A2uiMessage[];
  declare catalogId: string;
  declare articles: Record<string, ArticleSummary>;
  declare base: string | undefined;

  constructor() {
    super();
    this.messages = [];
    this.catalogId = '';
    this.articles = {};
  }

  /** The blocks to show and what was left out. */
  get result(): { blocks: BlockData[]; issues: Issue[] } {
    return answerBlocks(this.messages, this.catalogId, this.articles);
  }

  override render() {
    const { blocks, issues } = this.result;
    queueMicrotask(() => this.dispatchEvent(new CustomEvent('pf-issues', { detail: issues })));
    return html`<article class="pf-page">${blocks.map((b) => blockTemplate(b, this.base))}</article>`;
  }
}
if (!customElements.get('pf-page')) customElements.define('pf-page', PfPage);
