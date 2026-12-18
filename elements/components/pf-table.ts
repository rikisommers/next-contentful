import { css, html, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import {
  columnType,
  filterRows,
  formatValue,
  readTable,
  sortRows,
  type SortDirection,
  type TableColumn,
  type TableRow,
} from './table-data';

export type TableSelection = 'none' | 'single' | 'multiple';
export type TableDensity = 'comfortable' | 'compact';

/**
 * @category Data
 * @description A data table, self-contained: sorting, a filter field, row selection and pages. The
 * page writes a native `<table>` as its content, so the data is in the server HTML (and shows as a
 * plain table before the script loads); the element reads it (and watches for changes) and renders
 * its own table in shadow DOM. Each cell shows a copy of the page's cell content, kept in the
 * element's own light DOM and slotted into the cell, so the page's styles (classes, badges, links)
 * still apply and the reading order follows the sorted rows; the page's own nodes never move. Or set
 * `columns` and `rows` from script.
 *
 * Headings sort (a button in each `<th>`, `aria-sort` on the column): ascending, descending, then
 * as written. Numbers and dates sort by value; mark a column with `data-type="number|date|text"`
 * (numbers are inferred), give a cell a `data-value` to sort by something other than its text, and
 * `data-sortable="false"` to stop a column sorting. Rows keep their `data-id`. With `manual` the page
 * sorts, filters and pages the data itself (from the events) and the element only shows it.
 * @slot - A `<table>` (not rendered: the element draws its own).
 * @slot actions - Controls shown in the toolbar, beside the filter field.
 * @slot empty - Shown when no row matches (default: `empty-label`).
 * @prop columns, rows - The data. Read from the `<table>`; set them to replace it from script.
 * @prop caption - Names the table (default: the `<caption>`'s text). `hide-caption` keeps it for screen readers only.
 * @prop selection - `none` (default), `single` or `multiple`: a radio or checkbox per row.
 * @prop selected - The selected rows' ids.
 * @prop sortKey, sortDirection - The sorted column and direction (`sort-key`, `sort-direction`).
 * @prop filter - Shows only rows with a cell containing it. `searchable` shows a field for it.
 * @prop pageSize - Rows per page (`page-size`; 0, the default, shows every row). `page` is 1-based.
 * @prop total - With `manual`: how many rows there are in all, for the page count.
 * @prop density - `comfortable` (default) or `compact`. `striped` shades alternate rows.
 * @event pf-sort - `{ key, direction }` (direction `null` when back to as written). Bubbles.
 * @event pf-filter - `{ filter }`, as typed. Bubbles.
 * @event pf-page - `{ page }`. Bubbles.
 * @event pf-selection-change - `{ selected }`, the ids. Bubbles.
 * @csspart toolbar, search, scroll, table, header, sort, row, cell, footer, pager
 * @cssprop --pf-table-max-height - Height before the body scrolls under a sticky header (default none).
 */
export class PfTable extends PfComponent {
  static override properties = {
    caption: { type: String },
    hideCaption: { type: Boolean, attribute: 'hide-caption', reflect: true },
    selection: { type: String, reflect: true },
    selected: { attribute: false },
    sortKey: { type: String, attribute: 'sort-key', reflect: true },
    sortDirection: { type: String, attribute: 'sort-direction', reflect: true },
    filter: { type: String },
    searchable: { type: Boolean, reflect: true },
    searchLabel: { type: String, attribute: 'search-label' },
    pageSize: { type: Number, attribute: 'page-size' },
    page: { type: Number, reflect: true },
    total: { type: Number },
    manual: { type: Boolean, reflect: true },
    density: { type: String, reflect: true },
    striped: { type: Boolean, reflect: true },
    emptyLabel: { type: String, attribute: 'empty-label' },
    _announcement: { state: true },
  };
  declare caption: string | undefined;
  declare hideCaption: boolean;
  declare selection: TableSelection;
  declare selected: string[];
  declare sortKey: string | undefined;
  declare sortDirection: SortDirection | undefined;
  declare filter: string;
  declare searchable: boolean;
  declare searchLabel: string;
  declare pageSize: number;
  declare page: number;
  declare total: number | undefined;
  declare manual: boolean;
  declare density: TableDensity;
  declare striped: boolean;
  declare emptyLabel: string;
  declare _announcement: string;

  static override styles = css`
    :host {
      --_line: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 14%, transparent);
      --_pad-y: 0.625rem;
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: block;
      font-size: 0.875rem;
    }
    :host([density='compact']) { --_pad-y: 0.3125rem; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .toolbar { align-items: end; display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: space-between; margin-bottom: 0.5rem; }
    .toolbar[hidden] { display: none; }
    .search { display: flex; flex-direction: column; gap: 0.25rem; }
    .search span { font-weight: 500; }
    .search input {
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      border-radius: var(--token-input-radius, 0.375rem);
      color: inherit;
      font: inherit;
      min-width: 14rem;
      padding: 0.4375rem 0.625rem;
    }
    .search input:focus-visible, button:focus-visible, input[type]:focus-visible, .scroll:focus-visible {
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: 1px;
    }
    .scroll {
      border: 1px solid var(--_line);
      border-radius: 0.5rem;
      max-height: var(--pf-table-max-height, none);
      overflow: auto;
    }
    table { border-collapse: separate; border-spacing: 0; min-width: 100%; }
    caption { font-weight: 600; padding: 0.75rem; text-align: start; }
    :host([hide-caption]) caption {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    th, td { border-bottom: 1px solid var(--_line); padding: var(--_pad-y) 0.75rem; text-align: start; vertical-align: middle; }
    tbody tr:last-child > * { border-bottom: 0; }
    thead th {
      background: var(--token-surface-1, var(--surface1, var(--token-surface-background, var(--body-background-color, Canvas))));
      font-weight: 600;
      position: sticky;
      top: 0;
      white-space: nowrap;
      z-index: 1;
    }
    [data-align='end'] { text-align: end; }
    [data-align='center'] { text-align: center; }
    td[data-align='end'] { font-variant-numeric: tabular-nums; }
    :host([striped]) tbody tr:nth-child(even) { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 4%, transparent); }
    tbody tr:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent); }
    tbody tr[aria-selected='true'] { background: var(--token-table-row-selected-background, color-mix(in srgb, var(--accent-pri, currentColor) 14%, transparent)); }
    .select { width: 1px; }
    .select input { accent-color: var(--token-state-active-accent, var(--accent-pri, auto)); cursor: pointer; margin: 0; }
    .sort {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.25rem;
      margin: -0.125rem -0.25rem;
      padding: 0.125rem 0.25rem;
    }
    [data-align='end'] .sort { flex-direction: row-reverse; }
    .sort:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 8%, transparent); }
    .arrow { flex: none; height: 0.875rem; opacity: 0.35; transition: rotate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out); width: 0.875rem; }
    th[aria-sort] .arrow { opacity: 1; }
    th[aria-sort='descending'] .arrow { rotate: 180deg; }
    .empty td { color: var(--token-text-muted, var(--subtext-color, inherit)); padding: 1.5rem 0.75rem; text-align: center; }
    .footer { align-items: center; display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: space-between; margin-top: 0.5rem; }
    .footer[hidden] { display: none; }
    .range { color: var(--token-text-muted, var(--subtext-color, inherit)); }
    .pager { align-items: center; display: flex; gap: 0.25rem; }
    .pager button {
      align-items: center;
      background: none;
      border: 1px solid var(--_line);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 2rem;
      justify-content: center;
      width: 2rem;
    }
    .pager button:disabled { cursor: not-allowed; opacity: 0.4; }
    .pager button:not(:disabled):hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 8%, transparent); }
    .pager svg { height: 1rem; width: 1rem; }
    .pager span { min-width: 5rem; text-align: center; }
    @media (prefers-reduced-motion: reduce) { .arrow { transition: none; } }
  `;

  #observer: MutationObserver | null = null;
  #fromScript = false;
  #columns: TableColumn[] = [];
  #rows: TableRow[] = [];
  #captionFromTable = '';
  /** The slot showing each page cell's content, per row id and column key. */
  #cellSlots = new Map<string, Map<string, string>>();

  constructor() {
    super();
    this.hideCaption = false;
    this.selection = 'none';
    this.selected = [];
    this.filter = '';
    this.searchable = false;
    this.searchLabel = 'Filter rows';
    this.pageSize = 0;
    this.page = 1;
    this.manual = false;
    this.density = 'comfortable';
    this.striped = false;
    this.emptyLabel = 'No rows to show';
    this._announcement = '';
  }

  /** The columns. Setting them from script stops the element reading the page's table. */
  get columns(): TableColumn[] {
    return this.#columns;
  }
  set columns(columns: TableColumn[]) {
    this.#fromScript = true;
    this.#clearCells();
    const old = this.#columns;
    this.#columns = columns;
    this.requestUpdate('columns', old);
  }

  /** The rows, each `{ id, [column key]: value }`. Setting them from script stops the element reading the page's table. */
  get rows(): TableRow[] {
    return this.#rows;
  }
  set rows(rows: TableRow[]) {
    this.#fromScript = true;
    this.#clearCells();
    const old = this.#rows;
    this.#rows = rows;
    this.requestUpdate('rows', old);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    // Changes inside the element's own copies of the cells (an element in a cell upgrading and
    // setting its attributes) aren't the page's: reading again would copy again, without end.
    this.#observer = new MutationObserver((records) => {
      const own = (record: MutationRecord) => {
        const node = record.target instanceof Element ? record.target : record.target.parentElement;
        return !!node?.closest('[data-pf-table-cell]');
      };
      if (!records.every(own)) this.#read();
    });
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  /** Removes the element's copies of the page's cells. */
  #clearCells(): void {
    this.#cellSlots.clear();
    for (const copy of this.querySelectorAll(':scope > [data-pf-table-cell]')) copy.remove();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #read(): void {
    if (this.#fromScript) return;
    const table = this.querySelector(':scope > table');
    if (!table) return;
    const data = readTable(table as HTMLTableElement);
    this.#captionFromTable = data.caption;
    // A copy of each cell's content goes in the element's own light DOM, slotted into its cell in the
    // shadow table: the page's styles still apply to it, the reading order follows the sorted rows,
    // and the page's own nodes (React's) are never moved.
    this.#clearCells();
    const copies = document.createDocumentFragment();
    let n = 0;
    for (const [id, byKey] of data.cells) {
      const slots = new Map<string, string>();
      for (const [key, cell] of byKey) {
        const name = `cell-${n++}`;
        const copy = document.createElement('span');
        copy.slot = name;
        copy.dataset.pfTableCell = '';
        copy.style.display = 'contents';
        copy.append(...[...cell.childNodes].map((node) => node.cloneNode(true)));
        copies.append(copy);
        slots.set(key, name);
      }
      this.#cellSlots.set(id, slots);
    }
    this.append(copies);
    this.#observer?.takeRecords(); // the copies are the element's own change, not the page's
    const oldColumns = this.#columns;
    const oldRows = this.#rows;
    this.#columns = data.columns;
    this.#rows = data.rows;
    this.requestUpdate('columns', oldColumns);
    this.requestUpdate('rows', oldRows);
  }

  /** The rows that match the filter, sorted: what the pages are cut from. */
  get visibleRows(): TableRow[] {
    if (this.manual) return this.#rows;
    let rows = filterRows(this.#rows, this.#typedColumns, this.filter);
    if (this.sortKey && this.sortDirection) rows = sortRows(rows, this.sortKey, this.sortDirection);
    return rows;
  }

  get #typedColumns(): TableColumn[] {
    return this.#columns.map((column) => ({ ...column, type: columnType(column, this.#rows) }));
  }

  get #pageCount(): number {
    if (!this.pageSize) return 1;
    const count = this.manual ? (this.total ?? this.#rows.length) : this.visibleRows.length;
    return Math.max(1, Math.ceil(count / this.pageSize));
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Keep the page in range when the data or page size changes.
    if (!this.manual && (changed.has('rows' as keyof PfTable) || changed.has('pageSize') || changed.has('filter'))) {
      this.page = Math.min(Math.max(1, this.page || 1), this.#pageCount);
    }
  }

  #emit(type: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
  }

  #sort(column: TableColumn): void {
    let direction: SortDirection | undefined;
    if (this.sortKey !== column.key) direction = 'ascending';
    else if (this.sortDirection === 'ascending') direction = 'descending';
    this.sortKey = direction ? column.key : undefined;
    this.sortDirection = direction;
    if (!this.manual) this.page = 1;
    this._announcement = direction ? `Sorted by ${column.label}, ${direction}` : 'Rows in their original order';
    this.#emit('pf-sort', { key: column.key, direction: direction ?? null });
  }

  #onFilter = (event: Event): void => {
    event.stopPropagation();
    this.filter = (event.target as HTMLInputElement).value;
    if (!this.manual) {
      this.page = 1;
      const count = this.visibleRows.length;
      this._announcement = `${count} ${count === 1 ? 'row' : 'rows'}`;
    }
    this.#emit('pf-filter', { filter: this.filter });
  };

  #goTo(page: number): void {
    const next = Math.min(Math.max(1, page), this.#pageCount);
    if (next === this.page) return;
    this.page = next;
    this.#emit('pf-page', { page: next });
  }

  #setSelected(ids: string[]): void {
    this.selected = ids;
    this.#emit('pf-selection-change', { selected: [...ids] });
  }

  #toggleRow(id: string, on: boolean): void {
    if (this.selection === 'single') this.#setSelected(on ? [id] : []);
    else this.#setSelected(on ? [...new Set([...this.selected, id])] : this.selected.filter((s) => s !== id));
  }

  #toggleAll(on: boolean): void {
    const ids = this.visibleRows.map((row) => row.id);
    const others = this.selected.filter((id) => !ids.includes(id));
    this.#setSelected(on ? [...others, ...ids] : others);
  }

  #content(row: TableRow, column: TableColumn): unknown {
    const slot = this.#cellSlots.get(row.id)?.get(column.key);
    return slot ? html`<slot name=${slot}></slot>` : formatValue(row[column.key], column.type);
  }

  /** A row's name for its selection control: its first column, as shown. */
  #rowName(row: TableRow, columns: TableColumn[]): string {
    const column = columns[0];
    return column ? formatValue(row[column.key], column.type) : '';
  }

  #align(column: TableColumn): string {
    return column.align ?? (column.type === 'number' ? 'end' : 'start');
  }

  protected override render() {
    const columns = this.#typedColumns;
    const all = this.visibleRows;
    const size = this.pageSize > 0 ? this.pageSize : 0;
    const start = size && !this.manual ? (this.page - 1) * size : 0;
    const rows = size && !this.manual ? all.slice(start, start + size) : all;
    const count = this.manual ? (this.total ?? all.length) : all.length;
    const first = this.manual ? (this.page - 1) * size : start;
    const pages = this.#pageCount;
    const caption = this.caption ?? this.#captionFromTable;
    const selectable = this.selection === 'single' || this.selection === 'multiple';
    const chosenHere = all.filter((row) => this.selected.includes(row.id)).length;
    const radioName = `pf-table-${this.id || 'rows'}`;
    const span = columns.length + (selectable ? 1 : 0);

    return html`
      <div class="toolbar" part="toolbar" ?hidden=${!this.searchable && !this.querySelector(':scope > [slot="actions"]')}>
        ${this.searchable
          ? html`<label class="search" part="search"><span>${this.searchLabel}</span>
              <input type="search" .value=${live(this.filter)} @input=${this.#onFilter} @change=${(e: Event) => e.stopPropagation()} /></label>`
          : html`<span></span>`}
        <slot name="actions"></slot>
      </div>
      <div class="scroll" part="scroll" tabindex="0" role="region" aria-label=${caption || nothing}>
        <table part="table" aria-rowcount=${size ? count + 1 : nothing}>
          ${caption ? html`<caption>${caption}</caption>` : nothing}
          <thead>
            <tr part="header">
              ${selectable
                ? html`<th class="select" scope="col">${this.selection === 'multiple'
                    ? html`<input type="checkbox" aria-label="Select all rows"
                        .checked=${live(all.length > 0 && chosenHere === all.length)}
                        .indeterminate=${chosenHere > 0 && chosenHere < all.length}
                        @change=${(e: Event) => this.#toggleAll((e.target as HTMLInputElement).checked)} />`
                    : html`<span class="sr">Select</span>`}</th>`
                : nothing}
              ${columns.map((column) => {
                const sorted = this.sortKey === column.key && this.sortDirection ? this.sortDirection : undefined;
                const align = this.#align(column);
                return html`<th scope="col" data-align=${align} aria-sort=${sorted ?? nothing}>
                  ${column.sortable === false
                    ? column.label
                    : html`<button type="button" class="sort" part="sort" @click=${() => this.#sort(column)}>
                        ${column.label}<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M4 7l4-4 4 4"/></svg></button>`}
                </th>`;
              })}
            </tr>
          </thead>
          <tbody>
            ${rows.length
              ? repeat(rows, (row) => row.id, (row, index) => {
                  const on = this.selected.includes(row.id);
                  return html`<tr part="row" data-id=${row.id} aria-rowindex=${size ? first + index + 2 : nothing}
                    aria-selected=${selectable ? String(on) : nothing}>
                    ${selectable
                      ? html`<td class="select"><input type=${this.selection === 'single' ? 'radio' : 'checkbox'} name=${radioName}
                          aria-label=${`Select ${this.#rowName(row, columns) || `row ${first + index + 1}`}`} .checked=${live(on)}
                          @change=${(e: Event) => this.#toggleRow(row.id, (e.target as HTMLInputElement).checked)} /></td>`
                      : nothing}
                    ${columns.map((column) => html`<td part="cell" data-align=${this.#align(column)}>${this.#content(row, column)}</td>`)}
                  </tr>`;
                })
              : html`<tr class="empty"><td colspan=${span}><slot name="empty">${this.emptyLabel}</slot></td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="footer" part="footer" ?hidden=${!size}>
        <span class="range">${count ? `${first + 1}–${Math.min(first + size, count)} of ${count}` : `0 of 0`}</span>
        <nav class="pager" part="pager" aria-label="Pages">
          <button type="button" aria-label="Previous page" ?disabled=${this.page <= 1} @click=${() => this.#goTo(this.page - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m10 4-4 4 4 4"/></svg></button>
          <span>Page ${this.page} of ${pages}</span>
          <button type="button" aria-label="Next page" ?disabled=${this.page >= pages} @click=${() => this.#goTo(this.page + 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 4 4 4-4 4"/></svg></button>
        </nav>
      </div>
      <span class="sr" role="status">${this._announcement}</span>
    `;
  }
}

if (!customElements.get('pf-table')) customElements.define('pf-table', PfTable);

declare global {
  interface HTMLElementTagNameMap {
    'pf-table': PfTable;
  }
}
