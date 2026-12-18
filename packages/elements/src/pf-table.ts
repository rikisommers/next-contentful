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
  rowsFromItems,
  usesCells,
  type TableDataObject,
  type SortDirection,
  type TableColumn,
  type TableRow,
} from './table-data';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { table } from './messages/table';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...table };

export type TableSelection = 'none' | 'single' | 'multiple';
export type TableDensity = 'comfortable' | 'compact';
export type TableExportFormat = 'csv' | 'pdf';
/** `explicit`: the rows picked. `all-matching`: every row matching the filters, less `excluded`. */
export type SelectionScope = 'none' | 'explicit' | 'all-matching';

/** What is selected: `getSelection()` and `pf-selection-change`'s detail. */
export interface TableSelectionState {
  scope: SelectionScope;
  /** The picked ids. In `all-matching` scope with `manual`, empty: the server knows the set, the page doesn't. */
  selected: string[];
  /** Rows unticked after selecting every match. */
  excluded: string[];
  /** How many rows an action would affect. */
  count: number;
  /** True when `count` comes from `total` rather than from counted ids. */
  countIsEstimate: boolean;
}

/** The selection column's width once the table lays out by widths. */
const SELECT_WIDTH = 44;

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
 * @category Data Tables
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
 * @prop columns, rows - The data. Read from the `<table>`; set them to replace it from script. A
 *   column's `render(value, row)` draws its cells for script rows (a badge, a health dot, a menu),
 *   or, as plain data, `cell` names an element to draw them (`cellValue`, `cellProps`, `cellFields`,
 *   `cellMap` to turn values into its properties, `cellChildren` for elements inside it), `cellText`
 *   fills in a text template, `cellHref` makes a link, `cellAction` a button, `cellTooltip` adds a
 *   tooltip, and `headerCheckbox` puts a checkbox for the page's rows in a checkbox column's heading.
 *   A change in a cell's element (a checkbox, a switch, a radio, an inline edit) is written to its row
 *   in `rows` and fires `pf-cell-change`. An empty value shows a muted dash; a list is joined.
 * @prop data - `{ items, total? }`: the rows (ids from `row-id-field`) and, with `manual`, the total.
 * @prop rowIdField - Which field of `data`'s items is a row's id (`row-id-field`, default `id`).
 * @prop caption - Names the table (default: the `<caption>`'s text). `hide-caption` keeps it for screen readers only.
 * @prop selection - `none` (default), `single` or `multiple`: a radio or checkbox per row.
 * @prop selected - The selected rows' ids.
 * @prop rowSelectable - A function `(row) => boolean`: rows it refuses get a disabled checkbox.
 * @prop rowNoun, rowNounPlural - What a row is, for the selection bar (`row-noun`, `row-noun-plural`; "row", "rows").
 * With `selection="multiple"` a bar above the table counts the selection and offers Clear. When every
 * row on the page is selected and more match, it offers to select all of them: client-side that picks
 * their ids; with `manual` the selection becomes the query itself (`scope: 'all-matching'`, the ids
 * unknown, rows unticked since listed in `excluded`), and it ends when the filter changes.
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
 * @prop resizable - A handle at each heading's end edge resizes its column: drag it, or focus it and
 * press the arrow keys (Shift for bigger steps), Home for the narrowest, Enter (or double-click) to go
 * back to fitting the content. Fires `pf-column-resize`.
 * @prop columnWidths - Widths in pixels by column key (from `<th data-width>` too). Once a column has a
 * width the table lays out by widths, and long cell text wraps.
 * @prop pinnedColumns - How many leading columns stay in place when the table scrolls sideways
 * (`pinned-columns`; the selection column is pinned with them).
 * @event pf-sort - `{ key, direction }` (direction `null` when back to as written). Bubbles.
 * @event pf-filter - `{ filter }`, as typed. Bubbles.
 * @event pf-page - `{ page }`. Bubbles.
 * @event pf-selection-change - A `TableSelectionState`: `{ selected, scope, excluded, count, countIsEstimate }`. Bubbles.
 * @event pf-columns-change - `{ hidden, order }`: columns were shown, hidden or moved. Bubbles.
 * @event pf-page-size - `{ pageSize }`. Bubbles.
 * @event pf-column-resize - `{ key, width }` (width `null` when back to fitting the content). Bubbles.
 * @event pf-cell-change - `{ key, value, row, rows, previous }`: a cell drawn by an element changed, or a heading checkbox set its column; `rows` is every row changed. Bubbles and is cancelable: cancel it to refuse the change (the cell goes back).
 * @event pf-cell-action - `{ action, key, row }`: a cell's button (`cellAction`), a child with an `action`, or a menu item chosen in a cell. Bubbles.
 * @event pf-export - `{ format, columns, rows }`: the columns shown and the rows that match. Bubbles and is cancelable: cancel it to export yourself (CSV is downloaded otherwise).
 * @csspart none, cell-link, cell-action, column-check
 * @csspart toolbar, search, tool, panel, columns, resize, selection-bar, scroll, table, header, sort, row, cell, footer, pager, page-size
 * @cssprop --pf-table-bg - Behind pinned cells, which cover the cells scrolling under them (default: the page's background).
 * @cssprop --pf-table-max-height - Height before the body scrolls under a sticky header (default none).
 */
export class PfTable extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    caption: { type: String },
    hideCaption: { type: Boolean, attribute: 'hide-caption', reflect: true },
    selection: { type: String, reflect: true },
    selected: { attribute: false },
    rowSelectable: { attribute: false },
    rowNoun: { type: String, attribute: 'row-noun' },
    rowIdField: { type: String, attribute: 'row-id-field' },
    rowNounPlural: { type: String, attribute: 'row-noun-plural' },
    _scope: { state: true },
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
    resizable: { type: Boolean, reflect: true },
    columnWidths: { attribute: false },
    pinnedColumns: { type: Number, attribute: 'pinned-columns' },
    _pinOffsets: { state: true },
    _announcement: { state: true },
  };
  declare caption: string | undefined;
  declare hideCaption: boolean;
  declare selection: TableSelection;
  declare selected: string[];
  declare rowSelectable: ((row: TableRow) => boolean) | undefined;
  declare rowNoun: string | undefined;
  declare rowIdField: string;
  declare rowNounPlural: string | undefined;
  declare _scope: SelectionScope;
  #excluded = new Set<string>();
  declare sortKey: string | undefined;
  declare sortDirection: SortDirection | undefined;
  declare filter: string;
  declare filters: FilterGroup | null;
  declare searchable: boolean;
  declare searchLabel: string | undefined;
  declare pageSize: number;
  declare page: number;
  declare total: number | undefined;
  declare manual: boolean;
  declare density: TableDensity;
  declare striped: boolean;
  declare emptyLabel: string | undefined;
  declare hiddenColumns: string[];
  declare columnOrder: string[];
  declare columnManager: boolean;
  declare pageSizes: number[];
  declare export: TableExportFormat[];
  declare exportFilename: string | undefined;
  declare resizable: boolean;
  declare columnWidths: Record<string, number>;
  declare pinnedColumns: number;
  /** The pinned cells' inline-start offsets, in pixels, measured from the header. */
  declare _pinOffsets: number[];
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
    /* A positioned box, so a cell's content can sit on its edge (pf-health-dot display="bar"). */
    tbody td { position: relative; }
    tbody tr:last-child > * { border-bottom: 0; }
    thead th {
      background: var(--token-surface-1, var(--surface1, var(--token-surface-background, var(--body-background-color, Canvas))));
      font-weight: 600;
      position: sticky;
      top: 0;
      white-space: nowrap;
      z-index: 2;
    }
    [data-align='end'] { text-align: end; }
    [data-align='center'] { text-align: center; }
    td[data-align='end'] { font-variant-numeric: tabular-nums; }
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
    .none { color: var(--token-text-muted, var(--subtext-color, inherit)); }
    .cell-action { background: none; border: 0; color: var(--token-text-link, var(--accent-pri, inherit)); cursor: pointer; font: inherit; padding: 0; text-align: start; text-decoration: underline; text-underline-offset: 0.15em; }
    .cell-action:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    .column-check { margin: 0 0.375rem 0 0; vertical-align: middle; }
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
    table.fixed { table-layout: fixed; }
    table.fixed td { overflow-wrap: anywhere; }
    table.fixed thead th { overflow: hidden; text-overflow: ellipsis; }
    .resize {
      cursor: col-resize;
      inset-block: 0;
      inset-inline-end: 0;
      position: absolute;
      touch-action: none;
      width: 0.5rem;
      z-index: 1;
    }
    .resize::after {
      background: var(--_line);
      content: '';
      inset-block: 25%;
      inset-inline-end: 0;
      position: absolute;
      width: 1px;
    }
    .resize:hover::after, .resize:focus-visible::after, .resize[data-dragging]::after {
      background: var(--accent-pri, currentColor);
      inset-block: 0;
      width: 3px;
    }
    .resize:focus-visible { outline: none; }
    tbody tr { --_tint: transparent; background: var(--_tint); }
    :host([striped]) tbody tr:nth-child(even) { --_tint: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 4%, transparent); }
    tbody tr:hover { --_tint: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent); }
    tbody tr[aria-selected='true'] { --_tint: var(--token-table-row-selected-background, color-mix(in srgb, var(--accent-pri, currentColor) 14%, transparent)); }
    .bar {
      align-items: center;
      background: color-mix(in srgb, var(--accent-pri, currentColor) 10%, transparent);
      border-radius: 0.375rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 0.75rem;
      margin-bottom: 0.5rem;
      padding: 0.375rem 0.75rem;
    }
    .bar[hidden] { display: none; }
    .bar button {
      background: none;
      border: 0;
      color: inherit;
      cursor: pointer;
      font: inherit;
      font-weight: 600;
      padding: 0.125rem 0.25rem;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .select input:disabled { cursor: not-allowed; }
    .pinned {
      inset-inline-start: var(--_pin, 0);
      position: sticky;
      z-index: 1;
    }
    tbody .pinned { background: linear-gradient(var(--_tint), var(--_tint)), var(--pf-table-bg, var(--body-background-color, Canvas)); }
    thead .pinned { z-index: 3; }
    .pinned.edge { box-shadow: inset -1px 0 var(--_line), 4px 0 6px -4px rgb(0 0 0 / 0.18); }
    :host(:dir(rtl)) .pinned.edge { box-shadow: inset 1px 0 var(--_line), -4px 0 6px -4px rgb(0 0 0 / 0.18); }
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
    this.rowIdField = 'id';
    this._scope = 'none';
    this.filter = '';
    this.searchable = false;
    this.pageSize = 0;
    this.page = 1;
    this.manual = false;
    this.density = 'comfortable';
    this.striped = false;
    this.hiddenColumns = [];
    this.columnOrder = [];
    this.columnManager = false;
    this.pageSizes = [];
    this.export = [];
    this.resizable = false;
    this.columnWidths = {};
    this.pinnedColumns = 0;
    this._pinOffsets = [];
    this._announcement = '';
  }

  /** The columns. Setting them from script stops the element reading the page's table. */
  get columns(): TableColumn[] {
    return this.#columns;
  }
  set columns(columns: TableColumn[]) {
    this.#fromScript = true;
    this.#clearCells();
    // A cell element defined later: draw again once it is, with its own value property.
    for (const tag of new Set(columns.map((c) => c.cell).filter((t): t is string => !!t && t.includes('-') && !customElements.get(t)))) {
      customElements.whenDefined(tag).then(() => this.requestUpdate());
    }
    // Cells as plain data (elements, templates, links) need their module, loaded only then.
    if (!this.#cells && columns.some(usesCells)) {
      import('./table-cells').then((cells) => {
        this.#cells = cells;
        this.requestUpdate();
      });
    }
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
    this.#cells?.pruneCells(this.#cellElements, rows);
    const old = this.#rows;
    this.#rows = rows;
    this.requestUpdate('rows', old);
  }

  #items: TableDataObject | undefined;
  #cellElements = new Map<string, Element>();
  #cells: typeof import('./table-cells') | undefined;

  /** The data as one object, `{ items, total? }`: sets `rows` (ids from `row-id-field`) and `total`. */
  get data(): TableDataObject | undefined {
    return this.#items;
  }
  set data(data: TableDataObject | undefined) {
    this.#items = data;
    if (!data) return;
    if (data.total !== undefined) this.total = data.total;
    this.rows = rowsFromItems(data.items, this.rowIdField);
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

  #resizeObserver: ResizeObserver | null = null;
  #measureFrame = 0;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    cancelAnimationFrame(this.#measureFrame);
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
    let rows = filterRows(this.#rows, columns, this.filter, this.#i18n.lang);
    if (this.filters?.children.length) {
      const types = new Map(columns.map((column) => [column.key, column.type]));
      const filters = this.filters;
      rows = rows.filter((row) => matchesFilters(row, filters, (key, value) => formatValue(value, types.get(key), this.#i18n.lang)));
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
    if (changed.has('rowIdField') && changed.get('rowIdField') !== undefined && this.#items) this.data = this.#items;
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
    this._announcement = direction ? format(this.#i18n.t.sortedBy, { column: column.label, direction: this.#i18n.t[direction] }) : this.#i18n.t.originalOrder;
    this.#emit('pf-sort', { key: column.key, direction: direction ?? null });
  }

  #onFilter = (event: Event): void => {
    event.stopPropagation();
    this.filter = (event.target as HTMLInputElement).value;
    // Every match is a query: a new query ends it (client-side the picked ids stay).
    if (this._scope === 'all-matching') this.#changed(this.manual ? 'none' : 'explicit', this.manual ? [] : this.selected);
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

  #noun(n: number): string {
    return `${n.toLocaleString(this.#i18n.lang)} ${n === 1 ? (this.rowNoun ?? this.#i18n.t.row) : (this.rowNounPlural ?? this.#i18n.t.rows)}`;
  }

  /** How many rows match the filters: `total` with `manual`, else counted. */
  get #matching(): number {
    return this.manual ? (this.total ?? this.#rows.length) : this.visibleRows.length;
  }

  #canSelect(row: TableRow): boolean {
    return this.rowSelectable ? this.rowSelectable(row) !== false : true;
  }

  #isSelected(id: string): boolean {
    if (this._scope === 'all-matching' && this.manual) return !this.#excluded.has(id);
    return this.selected.includes(id);
  }

  /** What is selected. */
  getSelection(): TableSelectionState {
    const server = this._scope === 'all-matching' && this.manual;
    return {
      scope: this._scope,
      selected: server ? [] : [...this.selected],
      excluded: server ? [...this.#excluded] : [],
      count: server ? Math.max(0, this.#matching - this.#excluded.size) : this.selected.length,
      countIsEstimate: server,
    };
  }

  #changed(scope: SelectionScope, ids: string[], said?: string): void {
    this.selected = ids;
    this._scope = scope === 'all-matching' ? scope : ids.length ? 'explicit' : 'none';
    if (this._scope !== 'all-matching') this.#excluded.clear();
    if (said) this._announcement = said;
    this.#emit('pf-selection-change', this.getSelection());
  }

  #setSelected(ids: string[]): void {
    this.#changed('explicit', ids);
  }

  #toggleRow(row: TableRow, on: boolean): void {
    const id = row.id;
    if (this.selection === 'single') return this.#setSelected(on ? [id] : []);
    if (this._scope === 'all-matching' && this.manual) {
      if (on) this.#excluded.delete(id);
      else this.#excluded.add(id);
      return this.#changed('all-matching', []);
    }
    const ids = on ? [...new Set([...this.selected, id])] : this.selected.filter((s) => s !== id);
    // Client-side, unticking one of every match leaves an explicit list.
    this.#changed(on && this._scope === 'all-matching' ? 'all-matching' : 'explicit', ids);
  }

  /** Selects or clears the rows on the page (the selectable ones). */
  #toggleAll(rows: TableRow[], on: boolean): void {
    const ids = rows.filter((row) => this.#canSelect(row)).map((row) => row.id);
    if (this._scope === 'all-matching' && this.manual) {
      for (const id of ids) {
        if (on) this.#excluded.delete(id);
        else this.#excluded.add(id);
      }
      return this.#changed('all-matching', []);
    }
    const others = this.selected.filter((id) => !ids.includes(id));
    this.#setSelected(on ? [...others, ...ids] : others);
  }

  /** Selects every row matching the filters, on every page. */
  selectAllMatching(): void {
    if (this.selection !== 'multiple' || !this.#matching) return;
    this.#excluded.clear();
    const ids = this.manual ? [] : this.visibleRows.filter((row) => this.#canSelect(row)).map((row) => row.id);
    this.#changed('all-matching', ids, format(this.#i18n.t.allSelected, { rows: this.#noun(this.manual ? this.#matching : ids.length) }));
  }

  /** Clears the selection. */
  clearSelection(): void {
    if (this._scope === 'none' && !this.selected.length) return;
    this.#changed('none', [], this.#i18n.t.selectionCleared);
  }

  #bar(pageRows: TableRow[]) {
    if (this.selection !== 'multiple') return nothing;
    const { count, scope } = this.getSelection();
    const pageIds = pageRows.filter((row) => this.#canSelect(row)).map((row) => row.id);
    const pageAll = pageIds.length > 0 && pageIds.every((id) => this.#isSelected(id));
    const matching = this.#matching;
    const offer = scope !== 'all-matching' && pageAll && matching > count;
    return html`<div class="bar" part="selection-bar" ?hidden=${!count}>
      <span>${format(scope === 'all-matching' && count === matching ? this.#i18n.t.allSelected : this.#i18n.t.countSelected, { rows: this.#noun(count) })}</span>
      ${offer ? html`<button type="button" @click=${() => this.selectAllMatching()}>${format(this.#i18n.t.selectAllMatching, { rows: this.#noun(matching) })}</button>` : nothing}
      <button type="button" @click=${() => this.clearSelection()}>${this.#i18n.t.clearSelection}</button>
    </div>`;
  }

  #content(row: TableRow, column: TableColumn, columns: TableColumn[]): unknown {
    const slot = this.#cellSlots.get(row.id)?.get(column.key);
    if (slot) return html`<slot name=${slot}></slot>`;
    const value = row[column.key];
    if (usesCells(column)) {
      const label = column.cell ? format(this.#i18n.t.cellLabel, { column: column.label, row: this.#rowName(row, columns) }) : '';
      return this.#cells?.cellContent(this.#cellElements, row, column, column.cell ? '' : this.#plain(value, column), label) ?? nothing;
    }
    return column.render ? column.render(value, row) : this.#plain(value, column);
  }

  /** A value as text, lists joined; an empty one as a muted dash. */
  #plain(value: unknown, column: TableColumn): unknown {
    const lang = this.#i18n.lang;
    const text = Array.isArray(value)
      ? value.filter((v) => v !== null && v !== undefined && v !== '').map((v) => formatValue(v, column.type, lang)).join(this.#i18n.t.listSeparator)
      : formatValue(value, column.type, lang);
    return text === ''
      ? html`<span class="none" part="none"><span aria-hidden="true">—</span><span class="sr">${this.#i18n.t.noValue}</span></span>`
      : text;
  }

  /** A change, click or menu choice in a cell drawn from plain data: `pf-cell-change` or `pf-cell-action`. */
  #onCellEvent = (event: Event): void => {
    const cells = this.#cells;
    if (!cells) return;
    if (event.type === 'pf-change') cells.onCellChange(this, event);
    else if (event.type === 'pf-select') cells.onCellSelect(this, event);
    else cells.onCellClick(this, event);
  };

  /** A row's name for its selection control: its first column, as shown. */
  #rowName(row: TableRow, columns: TableColumn[]): string {
    const column = columns[0];
    return column ? formatValue(row[column.key], column.type, this.#i18n.lang) : '';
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
    this.#columnsChanged(format(this.#i18n.t.columnMoved, { column: column.label, position: to + 1, count: order.length }));
  }

  #showAll(): void {
    if (!this.hiddenColumns.length && !this.columnOrder.length) return;
    this.hiddenColumns = [];
    this.columnOrder = [];
    this.#columnsChanged(this.#i18n.t.allColumnsShown);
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
    this._announcement = this.#i18n.plural(rows.length, this.#i18n.t.exportedOne, this.#i18n.t.exportedOther);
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
        ? html`<button type="button" class="tool" part="tool" @click=${() => this.exportRows(formats[0])}>${download}${format(this.#i18n.t.exportFormat, { format: formats[0].toUpperCase() })}</button>`
        : html`<button type="button" class="tool" part="tool" popovertarget="export-panel" aria-haspopup="true">${download}${this.#i18n.t.export}</button>
          <div id="export-panel" class="panel" part="panel" popover @toggle=${this.#onPanelToggle} role="group" aria-label=${this.#i18n.t.export}>
            ${formats.map((f) => html`<button type="button" class="item" @click=${() => this.exportRows(f)}>${f.toUpperCase()}</button>`)}
          </div>`;
    if (!this.columnManager) return exportTool;
    const ordered = this.#ordered(this.#typedColumns);
    const shownCount = ordered.filter((c) => !this.hiddenColumns.includes(c.key)).length;
    const chevron = (d: string) => html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d=${d}/></svg>`;
    return html`${exportTool}
      <button type="button" class="tool" part="tool" popovertarget="columns-panel" aria-haspopup="dialog">
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M6 2.5v11M10 2.5v11"/></svg>${this.#i18n.t.columns}</button>
      <div id="columns-panel" class="panel" part="panel columns" popover role="dialog" aria-labelledby="columns-heading" @toggle=${this.#onPanelToggle}>
        <h2 id="columns-heading">${this.#i18n.t.columns}</h2>
        <ul>
          ${repeat(ordered, (c) => c.key, (column, i) => {
            const hidden = this.hiddenColumns.includes(column.key);
            return html`<li>
              <label><input type="checkbox" .checked=${live(!hidden)} ?disabled=${!hidden && shownCount <= 1}
                @change=${(e: Event) => { e.stopPropagation(); this.#setHidden(column, !(e.target as HTMLInputElement).checked); }} />${column.label}</label>
              <button type="button" aria-label=${format(this.#i18n.t.moveColumnUp, { column: column.label })} ?disabled=${i === 0} @click=${() => this.#move(column, -1)}>${chevron('m4 10 4-4 4 4')}</button>
              <button type="button" aria-label=${format(this.#i18n.t.moveColumnDown, { column: column.label })} ?disabled=${i === ordered.length - 1} @click=${() => this.#move(column, 1)}>${chevron('m4 6 4 4 4-4')}</button>
            </li>`;
          })}
        </ul>
        <button type="button" class="item" @click=${() => this.#showAll()}>${this.#i18n.t.showAllColumns}</button>
      </div>`;
  }

  /** A column's width: set by the page or a resize, else from `data-width`. */
  #width(column: TableColumn): number | undefined {
    return this.columnWidths[column.key] ?? column.width;
  }

  #minWidth(column: TableColumn): number {
    return column.minWidth ?? 48;
  }

  #setWidth(column: TableColumn, width: number | null, announce = true): void {
    const widths = { ...this.columnWidths };
    if (width === null) delete widths[column.key];
    else widths[column.key] = Math.max(this.#minWidth(column), Math.round(width));
    // The first width fixes the others at their current size, so only this column changes.
    if (width !== null && !this.#hasWidths()) {
      for (const th of this.renderRoot.querySelectorAll<HTMLElement>('thead th[data-key]')) {
        const key = th.dataset.key!;
        if (key !== column.key && widths[key] === undefined) widths[key] = Math.round(th.getBoundingClientRect().width);
      }
    }
    this.columnWidths = widths;
    if (announce) this._announcement = format(width === null ? this.#i18n.t.columnFits : this.#i18n.t.columnWidth, { column: column.label, width: widths[column.key] ?? '' });
    this.#emit('pf-column-resize', { key: column.key, width: width === null ? null : widths[column.key] });
  }

  /** A fixed layout needs the table's own width: the columns' sum, or the full width while some have none. */
  #tableWidth(columns: TableColumn[], selectable: boolean): string {
    if (!this.#hasWidths()) return '';
    const widths = columns.map((column) => this.#width(column));
    if (widths.some((w) => w === undefined)) return 'width:100%';
    return `width:${widths.reduce<number>((sum, w) => sum + (w ?? 0), selectable ? SELECT_WIDTH : 0)}px`;
  }

  #hasWidths(): boolean {
    return this.shownColumns.some((column) => this.#width(column) !== undefined);
  }

  #onResizeKey(event: KeyboardEvent, column: TableColumn): void {
    const th = (event.currentTarget as HTMLElement).closest('th')!;
    const current = this.#width(column) ?? th.getBoundingClientRect().width;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const step = event.shiftKey ? 64 : 16;
    let next: number | null | undefined;
    if (event.key === 'ArrowRight') next = current + (rtl ? -step : step);
    else if (event.key === 'ArrowLeft') next = current + (rtl ? step : -step);
    else if (event.key === 'Home') next = this.#minWidth(column);
    else if (event.key === 'Enter') next = null;
    if (next === undefined) return;
    event.preventDefault();
    this.#setWidth(column, next);
  }

  #onResizeStart(event: PointerEvent, column: TableColumn): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget as HTMLElement;
    const th = handle.closest('th')!;
    const start = th.getBoundingClientRect().width;
    const x = event.clientX;
    const rtl = getComputedStyle(this).direction === 'rtl';
    handle.setPointerCapture(event.pointerId);
    handle.toggleAttribute('data-dragging', true);
    const move = (e: PointerEvent) => this.#setWidth(column, start + (rtl ? x - e.clientX : e.clientX - x), false);
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      handle.toggleAttribute('data-dragging', false);
      const width = this.columnWidths[column.key];
      if (width !== undefined) this._announcement = format(this.#i18n.t.columnWidth, { column: column.label, width });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  /** How many leading cells per row are pinned: the selection cell and `pinned-columns` columns. */
  #pinnedCount(selectable: boolean): number {
    const n = Math.max(0, Math.min(this.pinnedColumns || 0, this.shownColumns.length));
    return n ? n + (selectable ? 1 : 0) : 0;
  }

  /** Measures the pinned header cells' offsets after layout (on the next frame, so a resize doesn't loop). */
  #measurePins = (): void => {
    cancelAnimationFrame(this.#measureFrame);
    this.#measureFrame = requestAnimationFrame(() => {
      const cells = [...this.renderRoot.querySelectorAll<HTMLElement>('thead tr > th')];
      const count = this.#pinnedCount(this.selection === 'single' || this.selection === 'multiple');
      const offsets: number[] = [];
      let left = 0;
      for (const cell of cells.slice(0, count)) {
        offsets.push(left);
        left += cell.getBoundingClientRect().width;
      }
      if (offsets.join() !== this._pinOffsets.join()) this._pinOffsets = offsets;
    });
  };

  protected override updated(changed: PropertyValues<this>): void {
    super.updated?.(changed);
    const pinning = this.#pinnedCount(true) > 0;
    const table = this.renderRoot.querySelector('table');
    if (pinning && table && !this.#resizeObserver) {
      this.#resizeObserver = new ResizeObserver(this.#measurePins);
      this.#resizeObserver.observe(table);
    } else if (!pinning && this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
    if (pinning && changed.has('_pinOffsets' as keyof PfTable) === false) this.#measurePins();
  }

  /** Class and offset for a cell in position `index` of its row. */
  #pin(index: number, count: number): { cls: string; style: string } {
    if (index >= count) return { cls: '', style: '' };
    return { cls: index === count - 1 ? 'pinned edge' : 'pinned', style: `--_pin:${this._pinOffsets[index] ?? 0}px` };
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
    const pageSelectable = rows.filter((row) => this.#canSelect(row));
    const chosenHere = pageSelectable.filter((row) => this.#isSelected(row.id)).length;
    const radioName = `pf-table-${this.id || 'rows'}`;
    const span = columns.length + (selectable ? 1 : 0);
    const pins = this.#pinnedCount(selectable);
    const lead = selectable ? 1 : 0;

    return html`
      <div class="toolbar" part="toolbar" ?hidden=${!this.searchable && !this.columnManager && !this.export?.length && !this.querySelector(':scope > [slot="actions"]')}>
        ${this.searchable
          ? html`<label class="search" part="search"><span>${(this.searchLabel ?? this.#i18n.t.filterRows)}</span>
              <input type="search" .value=${live(this.filter)} @input=${this.#onFilter} @change=${(e: Event) => e.stopPropagation()} /></label>`
          : html`<span></span>`}
        <div class="tools"><slot name="actions"></slot>${this.#tools()}</div>
      </div>
      ${this.#bar(rows)}
      <div class="scroll" part="scroll" tabindex="0" role="region" aria-label=${caption || nothing}>
        <table part="table" class=${this.#hasWidths() ? 'fixed' : ''} style=${this.#tableWidth(columns, selectable)}
          aria-rowcount=${size ? count + 1 : nothing}>
          ${caption ? html`<caption>${caption}</caption>` : nothing}
          ${this.#hasWidths()
            ? html`<colgroup>${selectable ? html`<col style=${`width:${SELECT_WIDTH}px`} />` : nothing}${columns.map((column) => {
                const width = this.#width(column);
                return html`<col style=${width ? `width:${width}px` : ''} />`;
              })}</colgroup>`
            : nothing}
          <thead>
            <tr part="header">
              ${selectable
                ? html`<th class=${`select ${this.#pin(0, pins).cls}`} style=${this.#pin(0, pins).style} scope="col">${this.selection === 'multiple'
                    ? html`<input type="checkbox" aria-label=${this.#i18n.t.selectAllOnPage} ?disabled=${!pageSelectable.length}
                        .checked=${live(pageSelectable.length > 0 && chosenHere === pageSelectable.length)}
                        .indeterminate=${chosenHere > 0 && chosenHere < pageSelectable.length}
                        @change=${(e: Event) => this.#toggleAll(rows, (e.target as HTMLInputElement).checked)} />`
                    : html`<span class="sr">${this.#i18n.t.select}</span>`}</th>`
                : nothing}
              ${columns.map((column, i) => {
                const sorted = this.sortKey === column.key && this.sortDirection ? this.sortDirection : undefined;
                const align = this.#align(column);
                const pin = this.#pin(i + lead, pins);
                const width = this.#width(column);
                return html`<th scope="col" data-key=${column.key} data-align=${align} aria-sort=${sorted ?? nothing} class=${pin.cls} style=${pin.style}>
                  ${column.headerCheckbox && this.#cells ? this.#cells.headerCheckbox(this, column, rows, format(this.#i18n.t.checkColumn, { column: column.label })) : nothing}
                  ${column.sortable === false
                    ? column.label
                    : html`<button type="button" class="sort" part="sort" @click=${() => this.#sort(column)}>
                        ${column.label}<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M4 7l4-4 4 4"/></svg></button>`}
                  ${this.resizable
                    ? html`<span class="resize" part="resize" role="separator" tabindex="0" aria-orientation="vertical"
                        aria-label=${format(this.#i18n.t.resizeColumn, { column: column.label })} aria-valuemin=${this.#minWidth(column)} aria-valuenow=${width ?? nothing}
                        aria-valuetext=${width ? format(this.#i18n.t.pixels, { width }) : this.#i18n.t.fitsContent}
                        @pointerdown=${(e: PointerEvent) => this.#onResizeStart(e, column)}
                        @keydown=${(e: KeyboardEvent) => this.#onResizeKey(e, column)}
                        @dblclick=${() => this.#setWidth(column, null)}></span>`
                    : nothing}
                </th>`;
              })}
            </tr>
          </thead>
          <tbody @pf-change=${this.#onCellEvent} @pf-select=${this.#onCellEvent} @click=${this.#onCellEvent}>
            ${rows.length
              ? repeat(rows, (row) => row.id, (row, index) => {
                  const on = this.#isSelected(row.id);
                  return html`<tr part="row" data-id=${row.id} aria-rowindex=${size ? first + index + 2 : nothing}
                    aria-selected=${selectable ? String(on) : nothing}>
                    ${selectable
                      ? html`<td class=${`select ${this.#pin(0, pins).cls}`} style=${this.#pin(0, pins).style}><input type=${this.selection === 'single' ? 'radio' : 'checkbox'} name=${radioName}
                          aria-label=${format(this.#i18n.t.selectRow, { row: this.#rowName(row, columns) || format(this.#i18n.t.rowNumber, { n: first + index + 1 }) })} .checked=${live(on)}
                          ?disabled=${!this.#canSelect(row)}
                          @change=${(e: Event) => this.#toggleRow(row, (e.target as HTMLInputElement).checked)} /></td>`
                      : nothing}
                    ${columns.map((column, i) => {
                      const pin = this.#pin(i + lead, pins);
                      return html`<td part="cell" data-key=${column.key} data-align=${this.#align(column)} class=${pin.cls} style=${pin.style}>${this.#content(row, column, columns)}</td>`;
                    })}
                  </tr>`;
                })
              : html`<tr class="empty"><td colspan=${span}><slot name="empty">${(this.emptyLabel ?? this.#i18n.t.noRows)}</slot></td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="footer" part="footer" ?hidden=${!size}>
        <span class="range">${format(this.#i18n.t.rangeOf, count ? { first: first + 1, last: Math.min(first + size, count), count } : { first: 0, last: 0, count: 0 })}</span>
        ${this.pageSizes?.length
          ? html`<label class="sizes" part="page-size">${this.#i18n.t.rowsPerPage}
              <select @change=${(e: Event) => { e.stopPropagation(); this.#setPageSize(Number((e.target as HTMLSelectElement).value)); }} @input=${(e: Event) => e.stopPropagation()}>
                ${[...new Set([...this.pageSizes, size].filter((n) => n > 0))].sort((a, b) => a - b).map((n) => html`<option value=${n} ?selected=${n === size}>${n}</option>`)}
              </select></label>`
          : nothing}
        <nav class="pager" part="pager" aria-label=${this.#i18n.t.pages}>
          <button type="button" aria-label=${this.#i18n.t.previousPage} ?disabled=${this.page <= 1} @click=${() => this.#goTo(this.page - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m10 4-4 4 4 4"/></svg></button>
          <span>${format(this.#i18n.t.pageOf, { page: this.page, pages })}</span>
          <button type="button" aria-label=${this.#i18n.t.nextPage} ?disabled=${this.page >= pages} @click=${() => this.#goTo(this.page + 1)}>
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
