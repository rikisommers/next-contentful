/**
 * Cells drawn by elements, for `pf-table` columns configured with `cell` (a tag name) rather than a
 * function. Each cell's element is kept per row and column and updated, not recreated, as the table
 * re-renders.
 * @module elements/components/table-cells
 */
import type { TableColumn, TableRow } from './table-data';

type WithCellValue = { cellValue?: string };

const assign = (el: Element, name: string, value: unknown): void => {
  if (name.includes('-')) {
    if (value === false || value === null || value === undefined) el.removeAttribute(name);
    else el.setAttribute(name, value === true ? '' : String(value));
  } else {
    (el as unknown as Record<string, unknown>)[name] = value;
  }
};

/** The property of `tag` that receives a column's value. */
export const valueProperty = (column: TableColumn): string =>
  column.cellValue ?? (customElements.get(column.cell ?? '') as WithCellValue | undefined)?.cellValue ?? 'value';

/** The element drawing `row`'s cell in `column`, from `cache` when there is one, updated. */
export function cellElement(cache: Map<string, Element>, row: TableRow, column: TableColumn): Element {
  const tag = column.cell!;
  const key = `${row.id}\u0000${column.key}`;
  let el = cache.get(key);
  if (!el || el.localName !== tag) {
    el = document.createElement(tag);
    cache.set(key, el);
  }
  assign(el, valueProperty(column), row[column.key]);
  for (const [name, value] of Object.entries(column.cellProps ?? {})) assign(el, name, value);
  for (const [name, field] of Object.entries(column.cellFields ?? {})) assign(el, name, row[field]);
  return el;
}

/** Drops the cached elements of rows that are gone. */
export function pruneCells(cache: Map<string, Element>, rows: TableRow[]): void {
  const ids = new Set(rows.map((row) => row.id));
  for (const key of cache.keys()) if (!ids.has(key.slice(0, key.indexOf('\u0000')))) cache.delete(key);
}
