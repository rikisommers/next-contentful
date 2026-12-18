/**
 * Cells configured as plain data, for `pf-table` columns that draw with an element (`cell`), a text
 * template (`cellText`), a link (`cellHref`), a button (`cellAction`) or a tooltip (`cellTooltip`),
 * and the heading checkbox of a checkbox column (`headerCheckbox`). Loaded by the table only when a
 * column needs it. Each cell's element is kept per row and column and updated, not recreated, as the
 * table re-renders; a change in it (a checkbox, a switch, an inline edit) is written back to the row.
 * @module elements/components/table-cells
 */
import { html, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import type { TableCellChild, TableColumn, TableRow } from './table-data';
import './pf-tooltip';

type WithCellValue = { cellValue?: string };
type Props = Record<string, unknown>;

/** What the cell module needs from the table. */
export interface CellHost extends HTMLElement {
  columns: TableColumn[];
  rows: TableRow[];
  requestUpdate(): void;
}

/** What `pf-cell-change` carries. */
export interface TableCellChangeDetail {
  /** The column's key. */
  key: string;
  value: unknown;
  /** The changed row, as it is now (the first, from a heading checkbox). */
  row: TableRow;
  /** Every row changed: one for a cell; for a radio column also the row it was taken from; for a heading checkbox the page's rows. */
  rows: TableRow[];
  /** The cell's value before, for a single cell. */
  previous?: unknown;
}

/** What `pf-cell-action` carries. */
export interface TableCellActionDetail {
  action: string;
  key: string;
  row: TableRow;
}

const assign = (el: Element, name: string, value: unknown): void => {
  if (name.includes('-')) {
    if (value === false || value === null || value === undefined) el.removeAttribute(name);
    else el.setAttribute(name, value === true ? '' : String(value));
  } else {
    (el as unknown as Props)[name] = value;
  }
};

const text = (value: unknown): string =>
  value === null || value === undefined ? '' : Array.isArray(value) ? value.filter((v) => v !== null && v !== undefined && v !== '').join(', ') : String(value);

/** A template with `{value}` and the row's `{field}`s filled in; `encode` for a URL. */
export const fill = (template: string, row: TableRow, value: unknown, encode = false): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const filled = text(key === 'value' ? value : row[key]);
    return encode ? encodeURIComponent(filled) : filled;
  });

/** The property of `tag` that receives a column's value. */
export const valueProperty = (column: TableColumn): string =>
  column.cellValue ?? (customElements.get(column.cell ?? '') as WithCellValue | undefined)?.cellValue ?? 'value';

/** The column's map applied to a value: the mapped value, or `*`'s, or the value itself. */
export function mapped(column: TableColumn, value: unknown): unknown {
  const map = column.cellMap;
  if (!map) return value;
  const key = text(value);
  return Object.hasOwn(map, key) ? map[key] : Object.hasOwn(map, '*') ? map['*'] : value;
}

const isProps = (value: unknown): value is Props => !!value && typeof value === 'object' && !Array.isArray(value);

/** Where each cell element sits: its row id and column key. */
const owners = new WeakMap<Element, { id: string; key: string }>();
/** Each cell element's own values of the properties a column's map sets, before it set them. */
const defaults = new WeakMap<Element, Map<string, unknown>>();
/** Each cell element's children, with the config that fills them. */
const childrenOf = new WeakMap<Element, Array<[Element, TableCellChild]>>();

function build(parent: Element, specs: TableCellChild[], made: Array<[Element, TableCellChild]>): void {
  for (const spec of specs) {
    const child = document.createElement(spec.tag);
    if (spec.slot) child.slot = spec.slot;
    if (spec.action) child.setAttribute('data-action', spec.action);
    parent.append(child);
    made.push([child, spec]);
    if (spec.children) build(child, spec.children, made);
  }
}

function fillChildren(el: Element, row: TableRow, value: unknown): void {
  for (const [child, spec] of childrenOf.get(el) ?? []) {
    for (const [name, v] of Object.entries(spec.props ?? {})) assign(child, name, v);
    for (const [name, field] of Object.entries(spec.fields ?? {})) assign(child, name, row[field]);
    if (spec.text !== undefined) {
      const filled = fill(spec.text, row, value);
      // Text goes before any child elements, which stay in place.
      const node = [...child.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
      if (node) node.textContent = filled;
      else child.prepend(filled);
    }
  }
}

/** Whether the column sets the element's label itself. */
const labelled = (column: TableColumn): boolean => 'label' in (column.cellProps ?? {}) || 'label' in (column.cellFields ?? {});

/** The element drawing `row`'s cell in `column`, from `cache` when there is one, updated. */
export function cellElement(cache: Map<string, Element>, row: TableRow, column: TableColumn, label = ''): Element {
  const tag = column.cell!;
  const key = `${row.id}\u0000${column.key}`;
  let el = cache.get(key);
  if (!el || el.localName !== tag) {
    el = document.createElement(tag);
    cache.set(key, el);
    const made: Array<[Element, TableCellChild]> = [];
    if (column.cellChildren) build(el, column.cellChildren, made);
    childrenOf.set(el, made);
  }
  owners.set(el, { id: row.id, key: column.key });
  const value = row[column.key];
  const shown = mapped(column, value);
  // Put back what other entries of the map set, so a cell whose value changes doesn't keep their props.
  const own = defaults.get(el) ?? new Map<string, unknown>();
  defaults.set(el, own);
  for (const entry of Object.values(column.cellMap ?? {})) {
    if (!isProps(entry)) continue;
    for (const name of Object.keys(entry)) {
      if (!own.has(name)) own.set(name, name.includes('-') ? (el.hasAttribute(name) ? el.getAttribute(name) : undefined) : (el as unknown as Props)[name]);
      assign(el, name, own.get(name));
    }
  }
  if (isProps(shown) && column.cellMap) {
    assign(el, valueProperty(column), value);
    for (const [name, v] of Object.entries(shown)) assign(el, name, v);
  } else {
    assign(el, valueProperty(column), shown);
  }
  for (const [name, v] of Object.entries(column.cellProps ?? {})) assign(el, name, v);
  for (const [name, field] of Object.entries(column.cellFields ?? {})) assign(el, name, row[field]);
  // A form control in a cell is named by its column and row, the label for screen readers only.
  if (label && !labelled(column) && ('hideLabel' in el || tag === 'pf-inline-edit')) {
    assign(el, 'label', label);
    if ('hideLabel' in el) assign(el, 'hideLabel', true);
  }
  fillChildren(el, row, value);
  return el;
}

/** Drops the cached elements of rows that are gone. */
export function pruneCells(cache: Map<string, Element>, rows: TableRow[]): void {
  const ids = new Set(rows.map((row) => row.id));
  for (const key of cache.keys()) if (!ids.has(key.slice(0, key.indexOf('\u0000')))) cache.delete(key);
}

/**
 * A cell's content: its element, or its text (`plain`, as the table formats it, unless `cellText`)
 * as a link or a button; with `cellTooltip`, in a tooltip.
 */
export function cellContent(cache: Map<string, Element>, row: TableRow, column: TableColumn, plain: unknown, label: string): unknown {
  const value = row[column.key];
  let content: unknown;
  if (column.cell) {
    content = cellElement(cache, row, column, label);
  } else {
    const shown = column.cellText ? fill(column.cellText, row, value) : plain;
    content = column.cellHref
      ? html`<a part="cell-link" href=${fill(column.cellHref, row, value, true)}>${shown}</a>`
      : column.cellAction
        ? html`<button type="button" class="cell-action" part="cell-action" data-action=${column.cellAction}>${shown}</button>`
        : shown;
  }
  if (!column.cellTooltip) return content;
  const tip = fill(column.cellTooltip, row, value);
  if (content instanceof Element) {
    content.slot = 'trigger';
    return html`<pf-tooltip>${content}<span>${tip}</span></pf-tooltip>`;
  }
  // Plain text gets a wrapper to describe; links and buttons are their own triggers.
  const trigger = column.cellHref || column.cellAction ? content : html`<span>${content}</span>`;
  return html`<pf-tooltip><span slot="trigger">${trigger}</span><span>${tip}</span></pf-tooltip>`;
}

/** Whether a row's cell in a column is disabled. */
const disabled = (column: TableColumn, row: TableRow): boolean =>
  !!column.cellProps?.disabled || (column.cellFields?.disabled !== undefined && !!row[column.cellFields.disabled]);

/** Writes values to rows, unless the page cancels `pf-cell-change`. Returns whether they were written. */
function commit(host: CellHost, column: TableColumn, values: Map<string, unknown>, value: unknown, previous?: unknown): boolean {
  const next = host.rows.map((row) => (values.has(row.id) ? { ...row, [column.key]: values.get(row.id) } : row));
  const changed = next.filter((row) => values.has(row.id));
  if (!changed.length) return true;
  const detail: TableCellChangeDetail = { key: column.key, value, row: changed.find((r) => r[column.key] === value) ?? changed[0]!, rows: changed };
  if (values.size === 1 || column.cell === 'pf-radio') detail.previous = previous;
  const event = new CustomEvent('pf-cell-change', { detail, bubbles: true, cancelable: true });
  if (!host.dispatchEvent(event)) {
    host.requestUpdate();
    return false;
  }
  host.rows = next;
  return true;
}

/**
 * A cell element's `pf-change`: the value written back to its row (and, in a radio column, taken from
 * the row that had it), announced as `pf-cell-change`. The element's own event goes no further.
 */
export function onCellChange(host: CellHost, event: Event): void {
  const el = event.target as Element;
  const at = owners.get(el);
  if (!at) return;
  event.stopPropagation();
  const column = host.columns.find((c) => c.key === at.key);
  const row = host.rows.find((r) => r.id === at.id);
  if (!column || !row || column.cellMap) return;
  const prop = valueProperty(column);
  const detail = ((event as CustomEvent).detail ?? {}) as Props;
  const value = prop in detail ? detail[prop] : (el as unknown as Props)[prop];
  const previous = row[column.key];
  if (Object.is(value, previous)) return;
  const values = new Map<string, unknown>([[row.id, value]]);
  if (el.localName === 'pf-radio' && value === true) {
    for (const other of host.rows) if (other.id !== row.id && other[column.key] === true) values.set(other.id, false);
  }
  if (!commit(host, column, values, value, previous)) {
    if (event.cancelable) event.preventDefault();
    (el as unknown as Props)[prop] = previous;
  }
}

const action = (host: CellHost, source: Element, name: string): void => {
  const td = source.closest('td');
  const key = td?.dataset.key;
  const row = host.rows.find((r) => r.id === td?.closest('tr')?.dataset.id);
  if (!row || !key) return;
  host.dispatchEvent(new CustomEvent('pf-cell-action', { detail: { action: name, key, row } satisfies TableCellActionDetail, bubbles: true }));
};

/** A click on a cell's button or a child with an `action` (menu items come through `onCellSelect`). */
export function onCellClick(host: CellHost, event: Event): void {
  for (const node of event.composedPath()) {
    if (node === host || !(node instanceof Element)) break;
    if (node.localName === 'pf-menu-item') return;
    const name = node.getAttribute('data-action');
    if (name) {
      action(host, node, name);
      return;
    }
  }
}

/** An item chosen in a cell's `pf-menu`: `pf-cell-action` with the item's action (or value). */
export function onCellSelect(host: CellHost, event: Event): void {
  const detail = (event as CustomEvent).detail as { value?: string; item?: Element } | undefined;
  const source = event.target as Element;
  if (!source.closest('td')) return;
  event.stopPropagation();
  const name = detail?.item?.getAttribute('data-action') ?? detail?.value;
  if (name) action(host, source, name);
}

/** The heading checkbox of a checkbox column: checks or clears the column for the page's rows. */
export function headerCheckbox(host: CellHost, column: TableColumn, pageRows: TableRow[], label: string): TemplateResult {
  const open = pageRows.filter((row) => !disabled(column, row));
  const on = open.filter((row) => row[column.key] === true).length;
  const set = (checked: boolean): void => {
    const values = new Map(open.filter((row) => row[column.key] !== checked).map((row) => [row.id, checked]));
    commit(host, column, values, checked);
  };
  return html`<input type="checkbox" class="column-check" part="column-check" aria-label=${label} ?disabled=${!open.length}
    .checked=${live(open.length > 0 && on === open.length)} .indeterminate=${on > 0 && on < open.length}
    @change=${(e: Event) => set((e.target as HTMLInputElement).checked)} />`;
}
