import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { canvas } from './messages/canvas';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...canvas };

/** How tiles are laid out: one column, or a grid of as many columns as fit. */
export type PfCanvasLayout = 'column' | 'grid';
/** How many grid columns a tile takes (its `data-span`): one, two (where two fit), or the whole row. */
export type PfCanvasSpan = '1' | '2' | 'full';

/**
 * @category Layout
 * @description Lays out the library's own components (`pf-card`, `pf-chart`, `pf-table`, the site's
 * blocks) as an answer, a report or a dashboard, in one column or a grid. It is layout only: the
 * tiles keep their own look. It sizes to its container, not the screen (it is a container named
 * `pf-canvas`), so the same tiles fit a chat message, a wide panel or a phone. A tile's
 * `data-span` sets its width in a grid: `2` (two columns where two fit) or `full` (the whole row).
 * While `loading`, placeholder tiles follow the tiles there so far, and new tiles fade in as they
 * arrive (not with reduced motion).
 * @slot - The tiles: any elements.
 * @slot title - The heading, if not given as `heading`.
 * @slot actions - Controls beside the heading.
 * @slot empty - Shown while there are no tiles and nothing is loading.
 * @prop heading - The heading; names the canvas.
 * @prop label - Its accessible name when there is no heading (default "Answer").
 * @prop layout - `column` (default) or `grid`. Reflected.
 * @prop loading - More tiles are coming: placeholders show and the canvas is busy. Reflected.
 * @prop placeholders - How many placeholder tiles show while loading (default 2).
 * @cssprop --pf-canvas-gap - Space between tiles (default 1rem).
 * @cssprop --pf-canvas-tile-min - The narrowest grid column (default 16rem).
 * @csspart canvas, header, title, actions, tiles, placeholder
 */
export class PfCanvas extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    heading: {},
    label: {},
    layout: { reflect: true },
    loading: { type: Boolean, reflect: true },
    placeholders: { type: Number },
    _tiles: { state: true },
  };
  declare heading: string | undefined;
  declare label: string | undefined;
  declare layout: PfCanvasLayout;
  declare loading: boolean;
  declare placeholders: number;
  declare _tiles: number;

  static override styles = css`
    :host { container: pf-canvas / inline-size; display: block; }
    :host([hidden]) { display: none; }
    [hidden] { display: none !important; }
    .canvas { display: flex; flex-direction: column; gap: var(--pf-canvas-gap, 1rem); }
    .header { align-items: center; display: flex; gap: 0.75rem; }
    .title { flex: 1; font-size: 1.125rem; font-weight: 600; line-height: 1.4; margin: 0; min-width: 0; }
    .actions { align-items: center; display: flex; gap: 0.5rem; }
    .tiles { display: grid; gap: var(--pf-canvas-gap, 1rem); grid-template-columns: minmax(0, 1fr); }
    :host([layout='grid']) .tiles { grid-auto-flow: row dense; grid-template-columns: repeat(auto-fill, minmax(min(var(--pf-canvas-tile-min, 16rem), 100%), 1fr)); }
    ::slotted(*) { min-width: 0; }
    :host([layout='grid']) ::slotted([data-span='full']) { grid-column: 1 / -1; }
    @container pf-canvas (min-width: 34rem) {
      :host([layout='grid']) ::slotted([data-span='2']) { grid-column: span 2; }
    }
    .placeholder { background: color-mix(in srgb, currentColor 6%, transparent); border-radius: var(--token-radius-md, 0.5rem); min-height: 7rem; }
    @media (prefers-reduced-motion: no-preference) {
      .placeholder { animation: pulse 1.6s ease-in-out infinite; }
      ::slotted(*) { animation: enter var(--duration-base, 0.3s) var(--ease-out-cubic, ease-out); }
    }
    @keyframes pulse { 50% { opacity: 0.5; } }
    @keyframes enter { from { opacity: 0; transform: translateY(0.5rem); } }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
  `;

  constructor() {
    super();
    this.layout = 'column';
    this.loading = false;
    this.placeholders = 2;
    this._tiles = 0;
  }

  #has(slot: string): boolean {
    return !!this.querySelector(`:scope > [slot="${slot}"]`);
  }

  #onTiles = (event: Event): void => {
    this._tiles = (event.target as HTMLSlotElement).assignedElements().length;
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this._tiles = [...this.children].filter((el) => !el.slot).length;
    super.willUpdate(changed);
  }

  protected override render() {
    const titled = Boolean(this.heading) || this.#has('title');
    const refresh = () => this.requestUpdate();
    const count = this.loading ? Math.max(0, Math.floor(this.placeholders || 0)) : 0;
    return html`<section class="canvas" part="canvas" aria-labelledby=${titled ? 'title' : nothing}
      aria-label=${titled ? nothing : (this.label ?? this.#i18n.t.canvasLabel)} aria-busy=${this.loading ? 'true' : 'false'}>
      <header class="header" part="header" ?hidden=${!titled && !this.#has('actions')}>
        <h2 class="title" id="title" part="title" ?hidden=${!titled}>${this.heading}<slot name="title" @slotchange=${refresh}></slot></h2>
        <div class="actions" part="actions" ?hidden=${!this.#has('actions')}><slot name="actions" @slotchange=${refresh}></slot></div>
      </header>
      <div class="tiles" part="tiles" ?hidden=${!this._tiles && !count}>
        <slot @slotchange=${this.#onTiles}></slot>
        ${Array.from({ length: count }, () => html`<div class="placeholder" part="placeholder" aria-hidden="true"></div>`)}
      </div>
      <div ?hidden=${Boolean(this._tiles) || this.loading}><slot name="empty"></slot></div>
      ${this.loading ? html`<span class="sr" role="status">${this.#i18n.t.canvasLoading}</span>` : nothing}
    </section>`;
  }
}

if (!customElements.get('pf-canvas')) customElements.define('pf-canvas', PfCanvas);

declare global {
  interface HTMLElementTagNameMap {
    'pf-canvas': PfCanvas;
  }
}
