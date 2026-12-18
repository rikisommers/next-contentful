/**
 * Tabular data for `pf-table` and `pf-chart`: columns and rows read from a native `<table>` the page
 * writes (so the data is in the server HTML), or set from script; and sorting, filtering and
 * formatting them. No DOM beyond reading the table.
 * @module elements/components/table-data
 */

/** How a column's values compare and display. */
export type ColumnType = 'text' | 'number' | 'date';
export type SortDirection = 'ascending' | 'descending';

export interface TableColumn {
  /** The key of its values in each row. */
  key: string;
  /** Its heading. */
  label: string;
  /** Inferred from the values when left out: `number` when every value is a number. */
  type?: ColumnType;
  /** `false` stops it sorting (default: sortable). */
  sortable?: boolean;
  /** Default: `end` for numbers, `start` otherwise. */
  align?: 'start' | 'center' | 'end';
  /** Its width in pixels (default: from its content). */
  width?: number;
  /** The narrowest it can be resized to, in pixels (default 48). */
  minWidth?: number;
  /**
   * What a cell shows, for rows set from script: given the value and its row, return text, a DOM
   * node or a Lit template (a badge, a health dot, a menu). Sorting, filtering and export still use
   * the value. Rows read from the page's table show the page's own cells instead.
   */
  render?: (value: unknown, row: TableRow) => unknown;
  /**
   * A custom element tag that draws each cell, for rows set from script (plain data, so a config can
   * be JSON). The column's value goes to the element's value property: `cellValue`, else the
   * element's static `cellValue`, else `value`.
   */
  cell?: string;
  /** The property (or attribute, when it has a hyphen) that receives the column's value. */
  cellValue?: string;
  /** Fixed properties for every cell's element; names with a hyphen are set as attributes. */
  cellProps?: Record<string, unknown>;
  /** Properties taken from other fields of the row: `{ subtitle: 'site' }`. */
  cellFields?: Record<string, string>;
  /**
   * The value mapped before it reaches the element: `{ up: 'good', down: 'bad', '*': 'unknown' }`
   * (`*` for any other value). An object sets several properties: `{ na: { label: 'N/A', plain: true } }`.
   * A mapped column isn't written back when its cell changes.
   */
  cellMap?: Record<string, unknown>;
  /** Elements inside each cell's element: menu items, buttons, an icon or an image in a slot. */
  cellChildren?: TableCellChild[];
  /** What a text cell shows, with `{value}` and the row's `{field}`s filled in: `'{value} ms'`. */
  cellText?: string;
  /** Makes each text cell a link, with the row's `{field}`s filled in: `'/hosts/{id}'`. */
  cellHref?: string;
  /** Makes each text cell a button: pressing it fires `pf-cell-action` with this action. */
  cellAction?: string;
  /** A tooltip on each cell, with `{value}` and the row's `{field}`s filled in. */
  cellTooltip?: string;
  /**
   * With `cell: 'pf-checkbox'` (or `pf-toggle-switch`): a checkbox in the heading that checks or
   * clears the column for the rows on the page, mixed when some are checked. Rows whose cell is
   * disabled (`cellFields: { disabled: … }`) are left alone.
   */
  headerCheckbox?: boolean;
}

/** An element inside a cell's element, from a column's `cellChildren`. */
export interface TableCellChild {
  tag: string;
  /** The slot it goes in. */
  slot?: string;
  /** Its text, with `{value}` and the row's `{field}`s filled in. */
  text?: string;
  /** Fixed properties; names with a hyphen are set as attributes. */
  props?: Record<string, unknown>;
  /** Properties from fields of the row. */
  fields?: Record<string, string>;
  /** Pressing it (or choosing it in a `pf-menu`) fires `pf-cell-action` with this action. */
  action?: string;
  children?: TableCellChild[];
}

/** Whether a column needs the cell module (`table-cells.ts`): it draws with an element, a template, a link or a button. */
export const usesCells = (column: TableColumn): boolean =>
  !!(column.cell || column.cellText || column.cellHref || column.cellAction || column.cellTooltip || column.headerCheckbox);

/** A row: its `id` and a value per column key. */
export type TableRow = { id: string } & Record<string, unknown>;

/** Table data as one object: the items, and with `manual` how many there are in all. */
export interface TableDataObject {
  items: Record<string, unknown>[];
  total?: number;
}

/** Items as rows: each row's `id` is its `idField` value (default `id`), or its index when it has none. */
export function rowsFromItems(items: Record<string, unknown>[], idField = 'id'): TableRow[] {
  return items.map((item, index) => {
    const id = item[idField];
    return { ...item, id: id === undefined || id === null || id === '' ? String(index) : String(id) };
  });
}

export interface TableData {
  caption: string;
  columns: TableColumn[];
  rows: TableRow[];
  /** The page's cells, per row id and column key, for showing their content as written. */
  cells: Map<string, Map<string, HTMLTableCellElement>>;
}

const slug = (text: string): string => text.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

/** A number written in a cell, ignoring currency signs, units, thousands separators and spaces. */
export function parseNumber(text: string): number | null {
  const cleaned = text.replace(/[\s,  ]/g, '').replace(/[−–]/g, '-');
  const match = /^[^\d.-]*(-?\d*\.?\d+(?:e[+-]?\d+)?)[^\d]*$/i.exec(cleaned);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

const parseDate = (text: string): number | null => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? null : time;
};

/** The value a cell holds: its `data-value` if set, else its text; numbers and dates parsed by type. */
export function cellValue(text: string, type: ColumnType | undefined): unknown {
  if (type === 'number') return parseNumber(text);
  if (type === 'date') return parseDate(text);
  return text;
}

/** A row's cells (`th` and `td`), in order. */
const cellsOf = (row: Element): HTMLTableCellElement[] => [...row.querySelectorAll<HTMLTableCellElement>(':scope > th, :scope > td')];

/** Columns and rows from a native table: `<th>`s in the `<thead>` (or the first row), rows from the `<tbody>`s. */
export function readTable(table: HTMLTableElement): TableData {
  const caption = table.querySelector(':scope > caption')?.textContent?.trim() ?? '';
  const allRows = [...table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tr, :scope > tfoot > tr')];
  const headRow = table.querySelector(':scope > thead > tr') ?? allRows[0];
  const bodyRows = [...table.querySelectorAll(':scope > tbody > tr, :scope > tr')].filter((row) => row !== headRow);
  const used = new Set<string>();
  const columns: TableColumn[] = (headRow ? cellsOf(headRow) : []).map((th, index) => {
    const label = th.textContent?.trim() ?? '';
    let key = th.dataset.key || slug(label) || `column-${index + 1}`;
    while (used.has(key)) key = `${key}-${index + 1}`;
    used.add(key);
    const column: TableColumn = { key, label };
    const type = th.dataset.type;
    if (type === 'text' || type === 'number' || type === 'date') column.type = type;
    if (th.dataset.sortable === 'false') column.sortable = false;
    const align = th.dataset.align;
    if (align === 'start' || align === 'center' || align === 'end') column.align = align;
    const width = Number(th.dataset.width);
    if (width > 0) column.width = width;
    const minWidth = Number(th.dataset.minWidth);
    if (minWidth > 0) column.minWidth = minWidth;
    return column;
  });
  const bodyCells = bodyRows.map(cellsOf);
  // Infer number columns: every non-empty cell reads as a number.
  for (const [index, column] of columns.entries()) {
    if (column.type) continue;
    const texts = bodyCells.map((cells) => rawText(cells[index])).filter((t) => t !== '');
    column.type = texts.length && texts.every((t) => parseNumber(t) !== null) ? 'number' : 'text';
  }
  const cells = new Map<string, Map<string, HTMLTableCellElement>>();
  const rows = bodyRows.map((tr, index) => {
    const id = (tr as HTMLElement).dataset.id || String(index);
    const row: TableRow = { id };
    const byKey = new Map<string, HTMLTableCellElement>();
    columns.forEach((column, i) => {
      const cell = bodyCells[index][i];
      if (!cell) return;
      byKey.set(column.key, cell);
      row[column.key] = cellValue(rawText(cell), column.type);
    });
    cells.set(id, byKey);
    return row;
  });
  return { caption, columns, rows, cells };
}

const rawText = (cell: HTMLTableCellElement | undefined): string =>
  cell ? (cell.dataset.value ?? cell.textContent ?? '').trim() : '';

const collator = typeof Intl !== 'undefined' ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;

/** Compares two values: numbers and dates by size, text by the reader's language; empty values last. */
export function compareValues(a: unknown, b: unknown): number {
  const emptyA = a === null || a === undefined || a === '';
  const emptyB = b === null || b === undefined || b === '';
  if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator ? collator.compare(String(a), String(b)) : String(a).localeCompare(String(b));
}

/** The rows sorted by one column (a stable sort; empty values stay last either way). */
export function sortRows(rows: readonly TableRow[], key: string, direction: SortDirection): TableRow[] {
  const sign = direction === 'descending' ? -1 : 1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      const a = x.row[key];
      const b = y.row[key];
      const empty = (v: unknown) => v === null || v === undefined || v === '';
      if (empty(a) || empty(b)) return compareValues(a, b) || x.index - y.index;
      return sign * compareValues(a, b) || x.index - y.index;
    })
    .map(({ row }) => row);
}

const fold = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** The rows with any cell containing `query` as shown (case- and accent-insensitive). */
export function filterRows(rows: readonly TableRow[], columns: readonly TableColumn[], query: string, locale?: string): TableRow[] {
  const q = fold(query.trim());
  if (!q) return [...rows];
  return rows.filter((row) => columns.some((column) => fold(formatValue(row[column.key], column.type, locale)).includes(q)));
}

/** A value as text, numbers and dates in the reader's locale. */
export function formatValue(value: unknown, type?: ColumnType, locale?: string): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.filter((v) => v !== null && v !== undefined && v !== '').map((v) => formatValue(v, type, locale)).join(', ');
  if (type === 'date' && (typeof value === 'number' || value instanceof Date)) return new Date(value).toLocaleDateString(locale);
  if (typeof value === 'number') return value.toLocaleString(locale);
  if (value instanceof Date) return value.toLocaleDateString(locale);
  return String(value);
}

/** The column's type, inferring `number` when every value is a number. */
export function columnType(column: TableColumn, rows: readonly TableRow[]): ColumnType {
  if (column.type) return column.type;
  const values = rows.map((row) => row[column.key]).filter((v) => v !== null && v !== undefined && v !== '');
  return values.length && values.every((v) => typeof v === 'number') ? 'number' : 'text';
}

/** A value as a CSV field: numbers as written by machines, dates as ISO days, quotes doubled. */
function csvField(value: unknown, type?: ColumnType): string {
  let text: string;
  if (value === null || value === undefined) text = '';
  else if (type === 'date' && (typeof value === 'number' || value instanceof Date)) text = new Date(value).toISOString().slice(0, 10);
  else if (value instanceof Date) text = value.toISOString();
  else text = String(value);
  return /[",\r\n]/.test(text) || /^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The rows as CSV (RFC 4180): a heading row, then a line per row, in the columns given. */
export function toCsv(columns: readonly TableColumn[], rows: readonly TableRow[]): string {
  const lines = [columns.map((column) => csvField(column.label)).join(',')];
  for (const row of rows) lines.push(columns.map((column) => csvField(row[column.key], column.type)).join(','));
  return `${lines.join('\r\n')}\r\n`;
}
