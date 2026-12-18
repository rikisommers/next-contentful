import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { clampItem, layoutHeight, moveItem, reflow, sameLayout, settle, type DashboardItem } from './dashboard-layout';
import './pf-menu';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { dashboard } from './messages/dashboard';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...dashboard };

const FULL = 24;
const DATA = ['data-x', 'data-y', 'data-w', 'data-h', 'data-min-w', 'data-min-h', 'data-max-w', 'data-max-h'];

interface Gesture {
  kind: 'move' | 'resize';
  id: string;
  pointer: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  stepX: number;
  stepY: number;
  start: DashboardItem;
  base: DashboardItem[];
  active: boolean;
}

const num = (el: Element, name: string): number | undefined => {
  const value = el.getAttribute(name);
  if (value === null || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * @category Layout
 * @description A dashboard: widgets on a 24-column grid that people drag to move and resize from
 * their corner, self-contained. Other widgets move down out of the way, and nothing is pulled up
 * into the gaps the owner left. The widgets are the page's elements, each with a `slot` naming it and
 * its place in `data-x`, `data-y`, `data-w`, `data-h` (and optional `data-min-w`, `data-min-h`,
 * `data-max-w`, `data-max-h`), so they're in the server HTML; or `items` from script, with the content
 * in elements whose `slot` is each item's `id`. Widgets are at least 2 by 2.
 *
 * Keyboard: each widget is a Tab stop; arrow keys move it a cell and Shift with arrow keys resizes
 * it; the change is announced. Each widget has an actions menu (Edit, Delete) that only reports the
 * choice. Below 768px wide the widgets flow in reading order onto 8 columns (4 below 480px), or with
 * `fixed-columns` keep their widths until 768px and then stack; the layout can't be changed there,
 * and the full-width layout is kept.
 * @slot <id> - Each widget's content, by its id.
 * @prop items - The layout (`DashboardItem[]`: `id`, `x`, `y`, `w`, `h`, optional `minW`, `minH`,
 * `maxW`, `maxH`). Reading it gives the current layout, people's changes included.
 * @prop readonly - Widgets keep their places: no moving, resizing or menu.
 * @prop dragHandle - A CSS selector: drags start only from matching elements in a widget (`drag-handle`).
 * @prop noAnimation - Widgets jump to their places instead of sliding (`no-animation`).
 * @prop fixedColumns - Keep widths down to 768px, then stack (`fixed-columns`).
 * @prop rowHeight - A row's height in px (`row-height`, default 80).
 * @prop gap - Space between widgets in px (default 8).
 * @prop label - Names the dashboard.
 * @prop editLabel, removeLabel, actionsLabel, keysHint - Text for the menu, its button and the keyboard hint.
 * @event pf-layout-change - A person moved or resized a widget; `detail` is `{ items, item }`: the whole layout to save (other widgets it pushed included) and the widget they changed.
 * @event pf-item-change - One per widget whose place or size changed; `detail.item`.
 * @event pf-edit - Edit was chosen in a widget's menu; `detail.item`.
 * @event pf-remove - Delete was chosen in a widget's menu; `detail.item`. Remove it from the layout yourself.
 * @csspart grid, widget, placeholder, resize-handle, menu
 * @cssprop --pf-dashboard-widget-bg - A widget's background (default `--surface1`).
 */
export class PfDashboard extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    readonly: { type: Boolean, reflect: true },
    dragHandle: { type: String, attribute: 'drag-handle' },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
    fixedColumns: { type: Boolean, attribute: 'fixed-columns' },
    rowHeight: { type: Number, attribute: 'row-height' },
    gap: { type: Number },
    label: { type: String },
    editLabel: { type: String, attribute: 'edit-label' },
    removeLabel: { type: String, attribute: 'remove-label' },
    actionsLabel: { type: String, attribute: 'actions-label' },
    keysHint: { type: String, attribute: 'keys-hint' },
    _layout: { state: true },
    _preview: { state: true },
    _columns: { state: true },
    _said: { state: true },
    _offset: { state: true },
  };
  declare readonly: boolean;
  declare dragHandle: string | undefined;
  declare noAnimation: boolean;
  declare fixedColumns: boolean;
  declare rowHeight: number;
  declare gap: number;
  declare label: string | undefined;
  declare editLabel: string | undefined;
  declare removeLabel: string | undefined;
  declare actionsLabel: string | undefined;
  declare keysHint: string | undefined;
  declare _layout: DashboardItem[];
  /** The layout while a widget is being moved or resized. */
  declare _preview: DashboardItem[] | null;
  /** Columns drawn: 24, or fewer on a narrow screen. */
  declare _columns: number;
  declare _said: string;
  /** How far the moving widget has been dragged, in px. */
  declare _offset: { dx: number; dy: number } | null;

  static override styles = css`
    :host { display: block; position: relative; }
    .grid {
      display: grid;
      grid-auto-rows: var(--_row);
      grid-template-columns: repeat(var(--_cols), minmax(0, 1fr));
      min-height: calc(var(--_rows) * var(--_row) + (var(--_rows) - 1) * var(--_gap));
      gap: var(--_gap);
      position: relative;
    }
    .widget {
      background: var(--pf-dashboard-widget-bg, var(--surface1, transparent));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 12%, transparent);
      border-radius: 0.5rem;
      box-sizing: border-box;
      min-height: 0;
      min-width: 0;
      outline: none;
      overflow: hidden;
      position: relative;
      touch-action: auto;
    }
    .widget.editable { cursor: grab; touch-action: none; }
    :host([drag-handle]) .widget.editable { cursor: auto; touch-action: auto; }
    .widget:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 2px; }
    .widget.moving { box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.2); cursor: grabbing; opacity: 0.9; z-index: 3; }
    .body { box-sizing: border-box; display: flex; flex-direction: column; height: 100%; overflow: auto; }
    ::slotted(*) { flex: 1 1 auto; min-height: 0; }
    .placeholder {
      background: color-mix(in srgb, var(--accent-pri, currentColor) 12%, transparent);
      border: 2px dashed color-mix(in srgb, var(--accent-pri, currentColor) 55%, transparent);
      border-radius: 0.5rem;
      box-sizing: border-box;
      pointer-events: none;
    }
    .menu { position: absolute; right: 0.25rem; top: 0.25rem; z-index: 2; }
    .menu::part(trigger) {
      align-items: center;
      background: var(--pf-dashboard-widget-bg, var(--surface1, Canvas));
      border: 0;
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 1.75rem;
      justify-content: center;
      opacity: 0.7;
      padding: 0;
      width: 1.75rem;
    }
    .menu::part(trigger):hover, .menu[open]::part(trigger) { opacity: 1; }
    .handle {
      bottom: 0;
      cursor: nwse-resize;
      height: 1rem;
      position: absolute;
      right: 0;
      touch-action: none;
      width: 1rem;
      z-index: 2;
    }
    .handle::after {
      border-bottom: 2px solid color-mix(in srgb, currentColor 45%, transparent);
      border-right: 2px solid color-mix(in srgb, currentColor 45%, transparent);
      bottom: 0.25rem;
      content: '';
      height: 0.375rem;
      position: absolute;
      right: 0.25rem;
      width: 0.375rem;
    }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
  `;

  #items: DashboardItem[] | undefined;
  #source: DashboardItem[] = [];
  #observer: MutationObserver | null = null;
  #resize: ResizeObserver | null = null;
  #gesture: Gesture | null = null;
  #rects = new Map<string, DOMRect>();

  constructor() {
    super();
    this.readonly = false;
    this.noAnimation = false;
    this.fixedColumns = false;
    this.rowHeight = 80;
    this.gap = 8;
    this._layout = [];
    this._preview = null;
    this._columns = FULL;
    this._said = '';
    this._offset = null;
  }

  /** The current layout on the full grid. */
  get items(): DashboardItem[] {
    return this._layout.map((item) => ({ ...item }));
  }
  set items(items: DashboardItem[] | undefined) {
    this.#items = items ? items.map((item) => ({ ...item })) : undefined;
    this.#apply();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#apply();
    this.#observer = new MutationObserver(() => this.#apply());
    this.#observer.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ['slot', ...DATA] });
    if (typeof ResizeObserver !== 'undefined') {
      this.#resize = new ResizeObserver(() => this.#measure());
      this.#resize.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#resize?.disconnect();
    this.#observer = null;
    this.#resize = null;
  }

  /** Widgets in the page's content: direct children with a `slot` and a place. */
  #fromChildren(): DashboardItem[] {
    return [...this.children]
      .filter((el) => el.getAttribute('slot'))
      .map((el) => {
        const item: DashboardItem = {
          id: el.getAttribute('slot')!,
          x: num(el, 'data-x') ?? 0,
          y: num(el, 'data-y') ?? 0,
          w: num(el, 'data-w') ?? 6,
          h: num(el, 'data-h') ?? 3,
        };
        const extra = { minW: num(el, 'data-min-w'), minH: num(el, 'data-min-h'), maxW: num(el, 'data-max-w'), maxH: num(el, 'data-max-h') };
        for (const [key, value] of Object.entries(extra)) if (value !== undefined) (item as unknown as Record<string, number>)[key] = value;
        return item;
      });
  }

  /** Takes the layout from `items` or the page; a layout equal to the current one changes nothing. */
  #apply(): void {
    const source = this.#items ?? this.#fromChildren();
    const same = source.length === this.#source.length && source.every((item, i) => JSON.stringify(item) === JSON.stringify(this.#source[i]));
    if (same && this._layout.length === source.length) return;
    this.#source = source;
    const settled = settle(source, FULL);
    if (!sameLayout(settled, this._layout) || settled.length !== this._layout.length) this._layout = settled;
  }

  #measure(): void {
    const width = this.getBoundingClientRect().width;
    if (!width) return;
    const columns = width <= 480 ? (this.fixedColumns ? 1 : 4) : width <= 768 ? (this.fixedColumns ? 1 : 8) : FULL;
    if (columns !== this._columns) this._columns = columns;
  }

  /** Whether people can change the layout now. */
  get editable(): boolean {
    return !this.readonly && this._columns === FULL;
  }

  /** The layout as drawn: the preview while a gesture runs, reflowed on a narrow screen. */
  #drawn(): DashboardItem[] {
    const layout = this._preview ?? this._layout;
    if (this._columns === FULL) return layout;
    return this.fixedColumns && this._columns === 1
      ? reflow(layout, FULL, 1)
      : reflow(layout, FULL, this._columns);
  }

  #name(id: string): string {
    const el = [...this.children].find((c) => c.getAttribute('slot') === id);
    const named = el?.getAttribute('aria-label') ?? el?.getAttribute('data-label');
    const heading = el?.querySelector('h1, h2, h3, h4, h5, h6')?.textContent?.replace(/\s+/g, ' ').trim();
    return named || heading || id;
  }

  #cell(id: string): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.widget[data-id="${CSS.escape(id)}"]`);
  }

  // Slides widgets from where they were to where they are now.
  protected override willUpdate(): void {
    this.#rects.clear();
    if (this.noAnimation || !this.hasUpdated || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const cell of this.renderRoot.querySelectorAll<HTMLElement>('.widget')) {
      this.#rects.set(cell.dataset.id!, cell.getBoundingClientRect());
    }
  }

  protected override updated(): void {
    for (const [id, before] of this.#rects) {
      if (this.#gesture?.active && this.#gesture.kind === 'move' && this.#gesture.id === id) continue;
      const cell = this.#cell(id);
      if (!cell) continue;
      const after = cell.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      cell.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    }
    this.#rects.clear();
  }

  #onPointerDown(event: PointerEvent, id: string, kind: 'move' | 'resize'): void {
    if (!this.editable || event.button !== 0 || this.#gesture) return;
    const path = event.composedPath() as Element[];
    if (kind === 'move') {
      if (path.some((el) => el instanceof Element && el.classList?.contains('menu'))) return;
      if (path.some((el) => el instanceof HTMLElement && el.matches?.('a[href], button, input, select, textarea, [contenteditable="true"], [role="button"]') && this.contains(el))) return;
      if (this.dragHandle && !path.some((el) => el instanceof Element && el.matches?.(this.dragHandle!) && this.contains(el))) return;
    }
    const grid = this.renderRoot.querySelector<HTMLElement>('.grid')!;
    const width = grid.getBoundingClientRect().width;
    const column = (width - this.gap * (FULL - 1)) / FULL;
    const start = this._layout.find((item) => item.id === id);
    if (!start) return;
    this.#gesture = {
      kind, id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0,
      stepX: column + this.gap, stepY: this.rowHeight + this.gap, start: { ...start }, base: this.items, active: false,
    };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    if (kind === 'resize') event.stopPropagation();
  }

  #onPointerMove(event: PointerEvent): void {
    const g = this.#gesture;
    if (!g || event.pointerId !== g.pointer) return;
    g.dx = event.clientX - g.startX;
    g.dy = event.clientY - g.startY;
    if (!g.active && Math.hypot(g.dx, g.dy) < 4) return;
    g.active = true;
    event.preventDefault();
    const to = g.kind === 'move'
      ? { x: g.start.x + Math.round(g.dx / g.stepX), y: g.start.y + Math.round(g.dy / g.stepY) }
      : { w: g.start.w + Math.round(g.dx / g.stepX), h: g.start.h + Math.round(g.dy / g.stepY) };
    const next = moveItem(g.base, g.id, to, FULL);
    if (!this._preview || !sameLayout(next, this._preview)) this._preview = next;
    if (g.kind === 'move') this._offset = { dx: g.dx, dy: g.dy };
  }

  #onPointerUp(event: PointerEvent): void {
    const g = this.#gesture;
    if (!g || event.pointerId !== g.pointer) return;
    this.#gesture = null;
    const preview = this._preview;
    // The widget slides from where it was dropped: it's measured, still offset, before the update.
    this._preview = null;
    this._offset = null;
    if (g.active && preview) this.#commit(preview, g.id);
  }

  #onKeyDown(event: KeyboardEvent, id: string): void {
    if (!this.editable || event.composedPath()[0] !== event.currentTarget) return;
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = step[event.key];
    if (!delta) return;
    event.preventDefault();
    const item = this._layout.find((i) => i.id === id)!;
    const to = event.shiftKey ? { w: item.w + delta[0], h: item.h + delta[1] } : { x: item.x + delta[0], y: item.y + delta[1] };
    const clamped = clampItem({ ...item, ...to }, FULL);
    if (clamped.x === item.x && clamped.y === item.y && clamped.w === item.w && clamped.h === item.h) return;
    this.#commit(moveItem(this._layout, id, to, FULL), id);
  }

  /** Takes a new layout from a person's change and reports it. */
  #commit(next: DashboardItem[], id: string): void {
    const before = this._layout;
    if (sameLayout(next, before)) return;
    this._layout = next;
    const moved = next.find((item) => item.id === id)!;
    const was = before.find((item) => item.id === id)!;
    const resized = moved.w !== was.w || moved.h !== was.h;
    this._said = resized
      ? format(this.#i18n.t.widgetSize, { name: this.#name(id), w: moved.w, h: moved.h })
      : format(this.#i18n.t.widgetPlace, { name: this.#name(id), x: moved.x + 1, y: moved.y + 1 });
    for (const item of next) {
      const old = before.find((o) => o.id === item.id);
      if (old && (old.x !== item.x || old.y !== item.y || old.w !== item.w || old.h !== item.h)) {
        this.dispatchEvent(new CustomEvent('pf-item-change', { detail: { item: { ...item } }, bubbles: true, composed: true }));
      }
    }
    this.dispatchEvent(new CustomEvent('pf-layout-change', { detail: { items: this.items, item: { ...moved } }, bubbles: true, composed: true }));
  }

  #onMenu(event: CustomEvent<{ value: string }>, id: string): void {
    const item = this._layout.find((i) => i.id === id);
    if (!item) return;
    const name = event.detail.value === 'edit' ? 'pf-edit' : 'pf-remove';
    this.dispatchEvent(new CustomEvent(name, { detail: { item: { ...item } }, bubbles: true, composed: true }));
  }

  protected override render() {
    const drawn = this.#drawn();
    const editable = this.editable;
    const g = this.#gesture;
    const placeholder = g?.active && this._preview ? this._preview.find((item) => item.id === g.id) : undefined;
    const moving = g?.active && g.kind === 'move' ? g.start : undefined;
    const rows = Math.max(1, layoutHeight(drawn));
    return html`<div class="grid" part="grid" role=${this.label ? 'region' : nothing} aria-label=${this.label || nothing}
        style="--_cols:${this._columns};--_row:${this.rowHeight}px;--_gap:${this.gap}px;--_rows:${rows}"
        @pointermove=${this.#onPointerMove} @pointerup=${this.#onPointerUp} @pointercancel=${this.#onPointerUp}>
        ${placeholder ? html`<div class="placeholder" part="placeholder" aria-hidden="true"
          style="grid-column:${placeholder.x + 1} / span ${placeholder.w};grid-row:${placeholder.y + 1} / span ${placeholder.h}"></div>` : nothing}
        ${drawn.map((item) => {
          const at = moving && item.id === g!.id ? moving : item;
          return html`<div class="widget ${editable ? 'editable' : ''} ${moving && item.id === g!.id ? 'moving' : ''}" part="widget"
            data-id=${item.id} role="group" aria-label=${this.#name(item.id)}
            aria-description=${editable ? (this.keysHint ?? this.#i18n.t.dashboardKeysHint) : nothing} tabindex=${editable ? '0' : nothing}
            style="grid-column:${at.x + 1} / span ${at.w};grid-row:${at.y + 1} / span ${at.h}${moving && item.id === g!.id && this._offset ? `;transform:translate(${this._offset.dx}px, ${this._offset.dy}px)` : ''}"
            @pointerdown=${(e: PointerEvent) => this.#onPointerDown(e, item.id, 'move')}
            @keydown=${(e: KeyboardEvent) => this.#onKeyDown(e, item.id)}>
            <div class="body"><slot name=${item.id}></slot></div>
            ${editable ? html`
              <pf-menu class="menu" part="menu" label=${(this.actionsLabel ?? this.#i18n.t.widgetActions)} align="end" @pf-select=${(e: CustomEvent<{ value: string }>) => this.#onMenu(e, item.id)}>
                <svg slot="trigger" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor"><circle cx="8" cy="3.5" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="8" cy="12.5" r="1.25"/></svg>
                <pf-menu-item value="edit">${(this.editLabel ?? this.#i18n.t.edit)}</pf-menu-item>
                <pf-menu-item value="remove">${(this.removeLabel ?? this.#i18n.t.delete)}</pf-menu-item>
              </pf-menu>
              <div class="handle" part="resize-handle" aria-hidden="true"
                @pointerdown=${(e: PointerEvent) => this.#onPointerDown(e, item.id, 'resize')}></div>` : nothing}
          </div>`;
        })}
      </div>
      <div class="sr" aria-live="polite">${this._said}</div>`;
  }
}

if (!customElements.get('pf-dashboard')) customElements.define('pf-dashboard', PfDashboard);

declare global {
  interface HTMLElementTagNameMap {
    'pf-dashboard': PfDashboard;
  }
}
