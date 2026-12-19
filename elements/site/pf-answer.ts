import { html, nothing, type TemplateResult } from 'lit';
import 'pf-elements/pf-canvas';
import 'pf-elements/pf-card';
import { PfElement } from './base';
import { answerBlocks, blockTemplate } from './pf-page';
import type { A2uiMessage, Issue } from '../../lib/a2ui/surface';
import type { ArticleSummary, BlockData } from '../../lib/blocks/types';

/** A case study as a card: its picture, title and client, linking to the article. */
function caseStudyCard(a: ArticleSummary, base: string): TemplateResult {
  const picture = a.img?.url && !a.img.contentType?.startsWith('video/') ? a.img.url : undefined;
  const subtitle = a.client ?? a.subtitle;
  return html`<pf-card card-title=${a.title ?? a.slug ?? ''} subtitle=${subtitle ?? nothing} title-size="h3" href=${`${base}/articles/${a.slug}`}>
    ${picture ? html`<img slot="media" src=${`${picture}?w=640&fm=webp&q=70`} alt="" loading="lazy" width="640" height="360" style="width:100%;height:100%;object-fit:cover" />` : nothing}
    ${a.client && a.subtitle ? html`<p style="margin:0">${a.subtitle}</p>` : nothing}
  </pf-card>`;
}

/**
 * The tiles for an answer's blocks: each case study is a card of its own (an article tile); any
 * other block (text, a list, a quote) is a section tile, the block's own element in an outlined
 * card across the row.
 */
export function answerTiles(blocks: BlockData[], base = ''): TemplateResult[] {
  return blocks.flatMap((block) =>
    block.type === 'articles'
      ? block.articles.map((a) => caseStudyCard(a, base))
      : [html`<pf-card variant="outline" data-span="full" data-block=${block.type}>${blockTemplate(block, base)}</pf-card>`]
  );
}

/**
 * @category Renderers
 * @description One chat answer on a `pf-canvas`: applies the A2UI messages, grounds them through
 * `lib/blocks/from-a2ui.ts` (as `pf-page` does) and lays the blocks out as tiles. Case studies
 * become `pf-card`s linking to their articles; other blocks sit in outlined cards across the row.
 * A same-site link followed from a tile fires a cancelable `pf-navigate` first, so the app's
 * router can take it.
 * @prop messages - A2UI v1.0 messages for one surface; set again as more arrive.
 * @prop catalogId - This site's catalog id.
 * @prop articles - Listed case studies by slug: the only ones cards may link to.
 * @prop heading - The canvas title: the visitor's question.
 * @prop layout - `column` (in a message) or `grid` (the canvas view).
 * @prop loading - More messages are coming.
 * @prop base - Origin for links when shown outside the site.
 * @event pf-issues - `detail` is the list of things left out, after each render.
 * @event pf-navigate - `detail.href`; cancel it to route the link yourself.
 */
export class PfAnswer extends PfElement {
  static override properties = {
    messages: { attribute: false },
    catalogId: { attribute: 'catalog-id' },
    articles: { attribute: false },
    heading: {},
    layout: {},
    loading: { type: Boolean },
    base: {},
  };
  declare messages: A2uiMessage[];
  declare catalogId: string;
  declare articles: Record<string, ArticleSummary>;
  declare heading: string | undefined;
  declare layout: 'column' | 'grid';
  declare loading: boolean;
  declare base: string | undefined;

  constructor() {
    super();
    this.messages = [];
    this.catalogId = '';
    this.articles = {};
    this.layout = 'column';
    this.loading = false;
    this.addEventListener('click', this.#onClick);
  }

  /** A tile's link: ask the app first (its router), else let the browser follow it. */
  #onClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement && !!n.href);
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    const navigate = new CustomEvent('pf-navigate', { detail: { href: url.pathname + url.search + url.hash }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(navigate)) event.preventDefault();
  };

  override render() {
    const { blocks, issues } = answerBlocks(this.messages, this.catalogId, this.articles);
    queueMicrotask(() => this.dispatchEvent(new CustomEvent<Issue[]>('pf-issues', { detail: issues })));
    const base = this.base?.replace(/\/$/, '') ?? '';
    return html`<pf-canvas heading=${this.heading ?? nothing} layout=${this.layout} ?loading=${this.loading}>${answerTiles(blocks, base)}</pf-canvas>`;
  }
}
if (!customElements.get('pf-answer')) customElements.define('pf-answer', PfAnswer);
