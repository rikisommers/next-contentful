import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { nextIndex } from './keys';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { gridPicker } from './messages/grid-picker';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...gridPicker };

/** A group of cells to tint (e.g. where a layout's text spans), with a legend entry. */
export interface GridHighlight {
  /** Names the group in the legend and in its cells' accessible names ("Title span"). */
  name: string;
  /** Any CSS colour. */
  color: string;
  /** The cells, as "row-col". */
  cells: string[];
  /** Extra legend text, shown in brackets (e.g. "6×2"). */
  detail?: string;
}

/** "row-col" as numbers, or null. */
function parseCell(value: unknown): { row: number; col: number } | null {
  if (typeof value !== 'string') return null;
  const m = /^(\d+)-(\d+)$/.exec(value);
  return m ? { row: Number(m[1]), col: Number(m[2]) } : null;
}

/** Every "row-col" in a grid, in row order. */
const gridValues = (cols: number, rows: number): string[] =>
  Array.from({ length: rows * cols }, (_, i) => `${Math.floor(i / cols)}-${i % cols}`);

/** Cell values from a list or a string separated by spaces or commas. */
const toList = (value: string | string[] | null | undefined): string[] | undefined => {
  if (Array.isArray(value)) return value;
  const list = value?.split(/[\s,]+/).filter(Boolean);
  return list?.length ? list : undefined;
};

interface Cell {
  value: string;
  row: number;
  col: number;
}

/**
 * @category Form Controls
 * @description A position picker: a grid of radio cells with a dot that slides to the selected one.
 * Renders its label, the grid and an optional legend in shadow DOM. One Tab stop; arrow keys move in
 * two dimensions, Home and End to the ends of the row (with Ctrl, of the grid). Fires `pf-change`;
 * form-associated (`name`).
 * @slot label - A label with markup, instead of `label`.
 * @prop label - Names the group (always: with `hide-label` it is read but not shown).
 * @prop hide-label - The label is for screen readers only.
 * @prop value - The selected cell, "row-col".
 * @prop cols - Columns (default 12).
 * @prop rows - Rows (default 12). A single row is drawn wider.
 * @prop options - The cells offered, as "row-col": a list, or a string separated by spaces or
 *   commas. Default (or empty): every cell. Cells outside the grid are left out.
 * @prop highlights - `GridHighlight[]`: groups of cells tinted in a colour, with a legend. Also takes
 *   JSON (attribute or string), so a framework can set it before the element loads.
 * @prop disabled - Can't be changed.
 * @prop name - Its form field name.
 * @event pf-change - The user picked a cell; `detail.value` ("row-col"). Bubbles. Setting `value` doesn't fire it.
 * @csspart label, legend, grid, cell, indicator
 */
export class PfGridPicker extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    value: { type: String, reflect: true },
    cols: { type: Number },
    rows: { type: Number },
    options: { converter: { fromAttribute: (v: string | null) => v } },
    highlights: { converter: { fromAttribute: (v: string | null) => v } },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
  };
  declare label: string | undefined;
  declare hideLabel: boolean;
  declare value: string | undefined;
  declare cols: number;
  declare rows: number;
  declare options: string[] | string | undefined;
  declare highlights: GridHighlight[] | string;
  declare disabled: boolean;
  declare name: string | undefined;

  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.5rem;
      color: var(--token-text-foreground, var(--text-color, inherit));
      font-size: 0.75rem;
      line-height: 1rem;
    }
    :host([disabled]) { opacity: 0.5; }
    :host([hide-label]) .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .legend { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 0; padding: 0; list-style: none; color: var(--token-text-active, var(--text-accent, inherit)); }
    .legend li { display: flex; align-items: center; gap: 0.25rem; }
    .swatch { width: 0.5rem; height: 0.5rem; border-radius: 2px; background: var(--tint); }
    .grid {
      position: relative;
      box-sizing: border-box;
      display: grid;
      grid-template-columns: repeat(var(--cols), 1fr);
      grid-template-rows: repeat(var(--rows), 1fr);
      gap: 1px;
      width: 100%;
      max-width: 400px;
      aspect-ratio: var(--cols) / var(--rows);
      overflow: hidden;
      border: 1px solid var(--token-border-muted, var(--surface3, #ccc));
      border-radius: 4px;
      background: var(--token-border-muted, var(--surface3, #ccc));
    }
    .grid.row { max-width: 600px; }
    .cell {
      min-width: 0;
      min-height: 0;
      padding: 0;
      border: 0;
      background: var(--token-surface-1, var(--surface1, Canvas));
      cursor: pointer;
    }
    .cell.tinted {
      background: color-mix(in srgb, var(--tint) 30%, var(--token-surface-1, var(--surface1, Canvas)));
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tint) 50%, transparent);
    }
    .cell:hover:not(:disabled) { background: var(--token-surface-0, var(--surface2, #eee)); }
    .cell:disabled { cursor: not-allowed; }
    .cell:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
    .indicator {
      position: absolute;
      top: calc((var(--row) + 0.5) / var(--rows) * 100%);
      left: calc((var(--col) + 0.5) / var(--cols) * 100%);
      width: calc(60% / var(--cols));
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      .indicator {
        transition:
          left var(--duration-slow, 0.6s) var(--ease-out-expo, ease-out),
          top var(--duration-slow, 0.6s) var(--ease-out-expo, ease-out);
      }
    }
  `;

  #internals: ElementInternals | undefined;

  constructor() {
    super();
    this.hideLabel = false;
    this.cols = 12;
    this.rows = 12;
    this.highlights = [];
    this.disabled = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  #highlights(): GridHighlight[] {
    if (Array.isArray(this.highlights)) return this.highlights;
    try {
      const list: unknown = JSON.parse(this.highlights || '[]');
      return Array.isArray(list) ? (list as GridHighlight[]) : [];
    } catch {
      return [];
    }
  }

  /** The cells offered, in row order, inside the grid. */
  #cells(): Cell[] {
    const values = toList(this.options) ?? gridValues(this.cols, this.rows);
    return values
      .flatMap((value) => {
        const p = parseCell(value);
        return p && p.row < this.rows && p.col < this.cols ? [{ value, ...p }] : [];
      })
      .sort((a, b) => a.row - b.row || a.col - b.col);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('name')) this.#internals?.setFormValue?.(this.value ?? null);
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? undefined;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  #select(value: string, focus: boolean): void {
    if (this.disabled) return;
    if (focus) {
      this.updateComplete.then(() =>
        this.renderRoot.querySelector<HTMLElement>(`.cell[data-value="${value}"]`)?.focus(),
      );
    }
    if (value === this.value) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value }, bubbles: true }));
  }

  #onKey = (event: KeyboardEvent): void => {
    const cells = this.#cells();
    const current = (event.target as HTMLElement).dataset?.value;
    const index = cells.findIndex((c) => c.value === current);
    const next = nextIndex(event.key, index, cells.length, { cols: this.cols, ctrl: event.ctrlKey || event.metaKey });
    if (next === null) return;
    event.preventDefault();
    this.#select(cells[next].value, true);
  };

  #onClick = (event: Event): void => {
    const value = (event.target as HTMLElement).closest<HTMLElement>('.cell')?.dataset.value;
    if (value) this.#select(value, false);
  };

  protected override render() {
    const cells = this.#cells();
    const current = cells.find((c) => c.value === this.value);
    const focusable = current?.value ?? cells[0]?.value;
    const highlights = this.#highlights();
    const tintOf = new Map<string, GridHighlight>();
    for (const h of [...highlights].reverse()) for (const cell of h.cells) tintOf.set(cell, h); // the first group wins
    return html`
      <span class="label" part="label" id="label"><slot name="label">${this.label}</slot></span>
      ${highlights.length
        ? html`<ul class="legend" part="legend">
            ${highlights.map(
              (h) => html`<li><span class="swatch" style="--tint: ${h.color}"></span>${h.name}${h.detail ? ` (${h.detail})` : ''}</li>`,
            )}
          </ul>`
        : nothing}
      <div class="grid ${this.rows === 1 ? 'row' : ''}" part="grid" role="radiogroup" aria-labelledby="label"
        aria-disabled=${this.disabled ? 'true' : nothing}
        style="--cols: ${this.cols}; --rows: ${this.rows}; --row: ${current?.row ?? 0}; --col: ${current?.col ?? 0}"
        @keydown=${this.#onKey} @click=${this.#onClick}>
        ${cells.map((cell) => {
          const tint = tintOf.get(cell.value);
          return html`<button class="cell ${tint ? 'tinted' : ''}" part="cell" type="button" role="radio"
            data-value=${cell.value} aria-checked=${cell.value === this.value ? 'true' : 'false'}
            aria-label=${format(tint ? this.#i18n.t.gridCellSpan : this.#i18n.t.gridCell, { row: cell.row + 1, col: cell.col + 1, span: tint?.name ?? '' })}
            tabindex=${cell.value === focusable ? 0 : -1} ?disabled=${this.disabled}
            style="grid-area: ${cell.row + 1} / ${cell.col + 1}${tint ? `; --tint: ${tint.color}` : ''}"></button>`;
        })}
        ${current ? html`<span class="indicator" part="indicator" aria-hidden="true"></span>` : nothing}
      </div>
    `;
  }
}

if (!customElements.get('pf-grid-picker')) customElements.define('pf-grid-picker', PfGridPicker);

declare global {
  interface HTMLElementTagNameMap {
    'pf-grid-picker': PfGridPicker;
  }
}
