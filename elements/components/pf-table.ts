import { css, html, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { placePanel } from './place';
import { matchesFilters, type FilterGroup } from './filter-tree';
import {
  columnType,
  filterRows,
  formatValue,
  readTable,
  sortRows,
  toCsv,
  type SortDirection,
  type TableColumn,
  type TableRow,
} from './table-data';

export type TableSelection = 'none' | 'single' | 'multiple';
export type TableDensity = 'comfortable' | 'compact';
export type TableExportFormat = 'csv' | 'pdf';

/** Reads `a, b` or `["a", "b"]` as a list of strings. */
const toList = (value: string | null): string[] => {
  if (!value) return [];
  const text = value.trim();
  if (text.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch { /* read as a plain list */ }
  }
  return text.split(/[\s,]+/).filter(Boolean);
};
const listConverter = { fromAttribute: toList, toAttribute: (value: string[]) => value.join(',') };
const sizesConverter = { fromAttribute: (value: string | null) => toList(value).map(Number).filter((n) => Number.isInteger(n) && n > 0) };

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
 * The toolbar can hold a column manager (`column-manager`: show, hide and reorder columns) and an
 * export button (`export="csv pdf"`: CSV is downloaded from the rows that match, in the columns
 * shown, unless the page cancels `pf-export` to make its own; PDF only fires the event). The footer can
 * offer page sizes (`page-sizes="10, 20, 50"`). Put a `<pf-reload-button slot="actions">` in the
 * toolbar for reloading (with `has-updates`).
 * @slot - A `<table>` (not rendered: the element draws its own).
 * @slot actions - Controls shown in the toolbar, beside the filter field.
 * @slot empty - Shown when no row matches (default: `empty-label`).
 * @prop columns, rows - The data. Read from the `<table>`; set them to replace it from script.
 * @prop caption - Names the table (default: the `<caption>`'s text). `hide-caption` keeps it for screen readers only.
 * @prop selection - `none` (default), `single` or `multiple`: a radio or checkbox per row.
 * @prop selected - The selected rows' ids.
 * @prop sortKey, sortDirection - The sorted column and direction (`sort-key`, `sort-direction`).
 * @prop filter - Shows only rows with a cell containing it. `searchable` shows a field for it.
 * @prop filters - Structured filters (a `FilterGroup` from `filter-tree.ts`, e.g. `pf-filter-form`'s `pf-submit`): only matching rows show. Field keys are column keys; values compare as shown.
 * @prop pageSize - Rows per page (`page-size`; 0, the default, shows every row). `page` is 1-based.
 * @prop total - With `manual`: how many rows there are in all, for the page count.
 * @prop density - `comfortable` (default) or `compact`. `striped` shades alternate rows.
 * @prop hiddenColumns - The keys of the columns not shown (`hidden-columns`, a comma list).
 * @prop columnOrder - The column keys in the order shown (`column-order`); columns left out follow, as written.
 * @prop columnManager - A Columns button in the toolbar opening a panel to show, hide and reorder columns (`column-manager`).
 * @prop pageSizes - Page sizes offered in the footer (`page-sizes`); choosing one fires `pf-page-size`.
 * @prop export - Export formats offered in the toolbar: `csv`, `pdf` or both.
 * @prop exportFilename - The CSV's file name (`export-filename`; default from the caption).
 * @event pf-sort - `{ key, direction }` (direction `null` when back to as written). Bubbles.
 * @event pf-filter - `{ filter }`, as typed. Bubbles.
 * @event pf-page - `{ page }`. Bubbles.
 * @event pf-selection-change - `{ selected }`, the ids. Bubbles.
 * @event pf-columns-change - `{ hidden, order }`: columns were shown, hidden or moved. Bubbles.
 * @event pf-page-size - `{ pageSize }`. Bubbles.
 * @event pf-export - `{ format, columns, rows }`: the columns shown and the rows that match. Bubbles and is cancelable: cancel it to export yourself (CSV is downloaded otherwise).
 * @csspart toolbar, search, tool, panel, columns, scroll, table, header, sort, row, cell, footer, pager, page-size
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
    filters: { attribute: false },
    searchable: { type: Boolean, reflect: true },
    searchLabel: { type: String, attribute: 'search-label' },
    pageSize: { type: Number, attribute: 'page-size' },
    page: { type: Number, reflect: true },
    total: { type: Number },
    manual: { type: Boolean, reflect: true },
    density: { type: String, reflect: true },
    striped: { type: Boolean, reflect: true },
    emptyLabel: { type: String, attribute: 'empty-label' },
    hiddenColumns: { attribute: 'hidden-columns', converter: listConverter },
    columnOrder: { attribute: 'column-order', converter: listConverter },
    columnManager: { type: Boolean, attribute: 'column-manager' },
    pageSizes: { attribute: 'page-sizes', converter: sizesConverter },
    export: { attribute: 'export', converter: { fromAttribute: (v: string | null) => toList(v).filter((f) => f === 'csv' || f === 'pdf') } },
    exportFilename: { type: String, attribute: 'export-filename' },
    _announcement: { state: true },
  };
  declare caption: string | undefined;
  declare hideCaption: boolean;
  declare selection: TableSelection;
  declare selected: string[];
  declare sortKey: string | undefined;
  declare sortDirection: SortDirection | undefined;
  declare filter: string;
  declare filters: FilterGroup | null;
  declare searchable: boolean;
  declare searchLabel: string;
  declare pageSize: number;
  declare page: number;
  declare total: number | undefined;
  declare manual: boolean;
  declare density: TableDensity;
  declare striped: boolean;
  declare emptyLabel: string;
  declare hiddenColumns: string[];
  declare columnOrder: string[];
  declare columnManager: boolean;
  declare pageSizes: number[];
  declare export: TableExportFormat[];
  declare exportFilename: string | undefined;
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
    .tools { align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem; margin-inline-start: auto; }
    .tool {
      align-items: center;
      background: none;
      border: 1px solid var(--_line);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      min-height: 2rem;
      padding: 0.25rem 0.625rem;
    }
    .tool:hover { background: color-mix(in srgb, var(--text-color, currentColor) 8%, transparent); }
    .tool svg { height: 1rem; width: 1rem; }
    .panel {
      background: var(--surface1, Canvas);
      border: 1px solid var(--_line);
      border-radius: 0.5rem;
      box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
      color: var(--text-color, CanvasText);
      font: inherit;
      font-size: 0.875rem;
      inset: auto;
      margin: 0;
      max-height: min(24rem, calc(100vh - 2rem));
      min-width: 12rem;
      overflow: auto;
      padding: 0.375rem;
      position: fixed;
    }
    .panel h2 { font-size: 0.75rem; font-weight: 600; margin: 0.25rem 0.375rem 0.375rem; }
    .panel ul { display: flex; flex-direction: column; gap: 0.125rem; list-style: none; margin: 0; padding: 0; }
    .panel li { align-items: center; display: flex; gap: 0.25rem; }
    .panel label { align-items: center; cursor: pointer; display: flex; flex: 1; gap: 0.5rem; padding: 0.25rem 0.375rem; }
    .panel input { accent-color: var(--accent-pri, auto); margin: 0; }
    .panel li button, .panel .item {
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      font: inherit;
      padding: 0.25rem;
    }
    .panel .item { display: block; padding: 0.375rem 0.5rem; text-align: start; width: 100%; }
    .panel li button:hover:not(:disabled), .panel .item:hover { background: color-mix(in srgb, var(--text-color, currentColor) 8%, transparent); }
    .panel li button:disabled { opacity: 0.3; cursor: default; }
    .panel li svg { display: block; height: 0.875rem; width: 0.875rem; }
    .panel :focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: -2px; }
    .sizes { align-items: center; display: flex; gap: 0.5rem; }
    .sizes select {
      background: var(--pf-field-bg, transparent);
      border: 1px solid var(--_line);
      border-radius: 0.375rem;
      color: inherit;
      font: inherit;
      padding: 0.25rem 0.375rem;
    }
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
    this.hiddenColumns = [];
    this.columnOrder = [];
    this.columnManager = false;
    this.pageSizes = [];
    this.export = [];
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
    this.#observer = new MutationObserver(() => this.#read());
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
    const columns = this.#typedColumns;
    let rows = filterRows(this.#rows, columns, this.filter);
    if (this.filters?.children.length) {
      const types = new Map(columns.map((column) => [column.key, column.type]));
      const filters = this.filters;
      rows = rows.filter((row) => matchesFilters(row, filters, (key, value) => formatValue(value, types.get(key))));
    }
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
    if (!this.manual && (changed.has('rows' as keyof PfTable) || changed.has('pageSize') || changed.has('filter') || changed.has('filters'))) {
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

  /** The columns in the order shown, hidden ones included. */
  #ordered(columns: TableColumn[]): TableColumn[] {
    if (!this.columnOrder.length) return columns;
    const rank = new Map(this.columnOrder.map((key, i) => [key, i]));
    return columns
      .map((column, i) => ({ column, i }))
      .sort((a, b) => (rank.get(a.column.key) ?? this.columnOrder.length + a.i) - (rank.get(b.column.key) ?? this.columnOrder.length + b.i))
      .map(({ column }) => column);
  }

  /** The columns shown, in order. */
  get shownColumns(): TableColumn[] {
    return this.#ordered(this.#typedColumns).filter((column) => !this.hiddenColumns.includes(column.key));
  }

  #columnsChanged(said: string): void {
    this._announcement = said;
    this.#emit('pf-columns-change', { hidden: [...this.hiddenColumns], order: this.#ordered(this.#columns).map((c) => c.key) });
  }

  #setHidden(column: TableColumn, hidden: boolean): void {
    if (hidden && this.shownColumns.length <= 1) return;
    this.hiddenColumns = hidden ? [...this.hiddenColumns, column.key] : this.hiddenColumns.filter((key) => key !== column.key);
    this.#columnsChanged(`${column.label} ${hidden ? 'hidden' : 'shown'}`);
  }

  #move(column: TableColumn, by: number): void {
    const order = this.#ordered(this.#columns).map((c) => c.key);
    const from = order.indexOf(column.key);
    const to = from + by;
    if (from < 0 || to < 0 || to >= order.length) return;
    order.splice(to, 0, ...order.splice(from, 1));
    this.columnOrder = order;
    this.#columnsChanged(`${column.label} moved to position ${to + 1} of ${order.length}`);
  }

  #showAll(): void {
    if (!this.hiddenColumns.length && !this.columnOrder.length) return;
    this.hiddenColumns = [];
    this.columnOrder = [];
    this.#columnsChanged('All columns shown, in their original order');
  }

  /** Places a toolbar panel under its button when it opens. */
  #onPanelToggle = (event: Event): void => {
    const panel = event.currentTarget as HTMLElement;
    if ((event as ToggleEvent).newState !== 'open') return;
    const button = this.renderRoot.querySelector(`[popovertarget="${panel.id}"]`);
    if (button) placePanel(button, panel, 'bottom', 'end', 4);
  };

  /** Exports the rows that match, in the columns shown: CSV is downloaded unless the page cancels `pf-export`. */
  exportRows(format: TableExportFormat): void {
    const columns = this.shownColumns;
    const rows = this.visibleRows;
    const event = new CustomEvent('pf-export', { detail: { format, columns, rows }, bubbles: true, cancelable: true });
    this.renderRoot.querySelector<HTMLElement>('#export-panel')?.hidePopover?.();
    if (!this.dispatchEvent(event) || format !== 'csv') return;
    const caption = this.caption ?? this.#captionFromTable;
    const name = this.exportFilename || `${caption.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'table'}.csv`;
    const url = URL.createObjectURL(new Blob([toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    this._announcement = `Exported ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`;
  }

  #setPageSize(size: number): void {
    if (size === this.pageSize) return;
    this.pageSize = size;
    this.page = 1;
    this.#emit('pf-page-size', { pageSize: size });
  }

  #tools() {
    const formats = this.export ?? [];
    const download = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v8m-3.5-3.5L8 10.5 11.5 7M3 13.5h10"/></svg>`;
    const exportTool = !formats.length ? nothing
      : formats.length === 1
        ? html`<button type="button" class="tool" part="tool" @click=${() => this.exportRows(formats[0])}>${download}Export ${formats[0].toUpperCase()}</button>`
        : html`<button type="button" class="tool" part="tool" popovertarget="export-panel" aria-haspopup="true">${download}Export</button>
          <div id="export-panel" class="panel" part="panel" popover @toggle=${this.#onPanelToggle} role="group" aria-label="Export">
            ${formats.map((f) => html`<button type="button" class="item" @click=${() => this.exportRows(f)}>${f.toUpperCase()}</button>`)}
          </div>`;
    if (!this.columnManager) return exportTool;
    const ordered = this.#ordered(this.#typedColumns);
    const shownCount = ordered.filter((c) => !this.hiddenColumns.includes(c.key)).length;
    const chevron = (d: string) => html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d=${d}/></svg>`;
    return html`${exportTool}
      <button type="button" class="tool" part="tool" popovertarget="columns-panel" aria-haspopup="dialog">
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M6 2.5v11M10 2.5v11"/></svg>Columns</button>
      <div id="columns-panel" class="panel" part="panel columns" popover role="dialog" aria-labelledby="columns-heading" @toggle=${this.#onPanelToggle}>
        <h2 id="columns-heading">Columns</h2>
        <ul>
          ${repeat(ordered, (c) => c.key, (column, i) => {
            const hidden = this.hiddenColumns.includes(column.key);
            return html`<li>
              <label><input type="checkbox" .checked=${live(!hidden)} ?disabled=${!hidden && shownCount <= 1}
                @change=${(e: Event) => { e.stopPropagation(); this.#setHidden(column, !(e.target as HTMLInputElement).checked); }} />${column.label}</label>
              <button type="button" aria-label=${`Move ${column.label} up`} ?disabled=${i === 0} @click=${() => this.#move(column, -1)}>${chevron('m4 10 4-4 4 4')}</button>
              <button type="button" aria-label=${`Move ${column.label} down`} ?disabled=${i === ordered.length - 1} @click=${() => this.#move(column, 1)}>${chevron('m4 6 4 4 4-4')}</button>
            </li>`;
          })}
        </ul>
        <button type="button" class="item" @click=${() => this.#showAll()}>Show all, as written</button>
      </div>`;
  }

  #align(column: TableColumn): string {
    return column.align ?? (column.type === 'number' ? 'end' : 'start');
  }

  protected override render() {
    const columns = this.shownColumns;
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
      <div class="toolbar" part="toolbar" ?hidden=${!this.searchable && !this.columnManager && !this.export?.length && !this.querySelector(':scope > [slot="actions"]')}>
        ${this.searchable
          ? html`<label class="search" part="search"><span>${this.searchLabel}</span>
              <input type="search" .value=${live(this.filter)} @input=${this.#onFilter} @change=${(e: Event) => e.stopPropagation()} /></label>`
          : html`<span></span>`}
        <div class="tools"><slot name="actions"></slot>${this.#tools()}</div>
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
        ${this.pageSizes?.length
          ? html`<label class="sizes" part="page-size">Rows per page
              <select @change=${(e: Event) => { e.stopPropagation(); this.#setPageSize(Number((e.target as HTMLSelectElement).value)); }} @input=${(e: Event) => e.stopPropagation()}>
                ${[...new Set([...this.pageSizes, size].filter((n) => n > 0))].sort((a, b) => a - b).map((n) => html`<option value=${n} ?selected=${n === size}>${n}</option>`)}
              </select></label>`
          : nothing}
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
