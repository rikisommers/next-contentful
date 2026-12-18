import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-table';
import type { PfTable } from '../../elements/components/pf-table';
import { compareValues, filterRows, parseNumber, readTable, rowsFromItems, sortRows, toCsv, type TableRow } from '../../elements/components/table-data';

afterEach(() => document.body.replaceChildren());

const TABLE = `
  <table>
    <caption>Releases</caption>
    <thead><tr><th>Name</th><th>Owner</th><th data-type="number">Users</th><th data-type="date">Released</th><th data-sortable="false">Notes</th></tr></thead>
    <tbody>
      <tr data-id="a"><td><a href="#a">Atlas</a></td><td>Design</td><td>12,840</td><td data-value="2026-03-14">Mar 14</td><td>x</td></tr>
      <tr data-id="b"><td>Beacon</td><td>Platform</td><td>3,120</td><td data-value="2026-07-02">Jul 2</td><td>y</td></tr>
      <tr data-id="c"><td>Cobalt</td><td>Growth</td><td>48,210</td><td data-value="2025-11-20">Nov 20</td><td>z</td></tr>
      <tr data-id="d"><td>Émile</td><td>Platform</td><td></td><td data-value="2027-01-10">Jan 10</td><td>w</td></tr>
    </tbody>
  </table>`;

/** What a shadow cell shows: its text, or the text of what's slotted into it. */
const shown = (cell: Element | null | undefined): string => {
  if (!cell) return '';
  const slot = cell.querySelector('slot');
  const text = slot ? slot.assignedNodes({ flatten: true }).map((n) => n.textContent).join('') : cell.textContent ?? '';
  return text.trim();
};

const mount = async (attrs = '', markup = TABLE) => {
  document.body.innerHTML = `<pf-table ${attrs}>${markup}</pf-table>`;
  const el = document.querySelector('pf-table') as PfTable;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const names = () => [...root.querySelectorAll('tbody tr')].map((tr) => shown(tr.querySelector('td:not(.select)')));
  const header = (label: string) => [...root.querySelectorAll('thead th')].find((th) => th.textContent?.includes(label))!;
  const sortBy = async (label: string) => {
    header(label).querySelector('button')!.click();
    await el.updateComplete;
  };
  return { el, root, names, header, sortBy };
};

describe('table data', () => {
  it('reads numbers written with separators, signs and units', () => {
    expect(parseNumber('12,840')).toBe(12840);
    expect(parseNumber('$1,200.50')).toBe(1200.5);
    expect(parseNumber('−3')).toBe(-3);
    expect(parseNumber('45%')).toBe(45);
    expect(parseNumber('Atlas')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });

  it('reads columns, types, ids and values from a native table', () => {
    document.body.innerHTML = TABLE;
    const data = readTable(document.querySelector('table')!);
    expect(data.caption).toBe('Releases');
    expect(data.columns.map((c) => [c.key, c.type])).toEqual([
      ['name', 'text'], ['owner', 'text'], ['users', 'number'], ['released', 'date'], ['notes', 'text'],
    ]);
    expect(data.columns[4].sortable).toBe(false);
    expect(data.rows.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(data.rows[0].users).toBe(12840);
    expect(data.rows[0].released).toBe(Date.parse('2026-03-14'));
    expect(data.rows[3].users).toBeNull();
  });

  it('reads a cell as its data-value, else its text, else what its elements show', () => {
    customElements.define('x-shown', class extends HTMLElement { get textValue() { return `${this.getAttribute('a')} ${this.getAttribute('b')}`; } });
    document.body.innerHTML = `<table><thead><tr><th>A</th></tr></thead><tbody>
      <tr><td data-value="7"><x-shown a="x" b="y"></x-shown></td></tr>
      <tr><td>Text <x-shown a="x" b="y"></x-shown></td></tr>
      <tr><td><x-shown a="North" b="Building A"></x-shown></td></tr>
      <tr><td><x-plain label="Online"></x-plain></td></tr>
      <tr><td><span aria-label="Critical"></span></td></tr>
    </tbody></table>`;
    const { rows, columns } = readTable(document.querySelector('table')!);
    expect(rows.map((r) => r[columns[0].key])).toEqual(['7', 'Text', 'North Building A', 'Online', 'Critical']);
  });

  it('infers number columns and keeps keys unique', () => {
    document.body.innerHTML = '<table><tr><th>A</th><th>A</th></tr><tr><td>1</td><td>x</td></tr></table>';
    const data = readTable(document.querySelector('table')!);
    expect(data.columns.map((c) => c.key)).toEqual(['a', 'a-2']);
    expect(data.columns[0].type).toBe('number');
    expect(data.rows).toHaveLength(1);
  });

  it('sorts stably by value, empty values last in either direction', () => {
    const rows: TableRow[] = [
      { id: '1', n: 3 }, { id: '2', n: null }, { id: '3', n: 1 }, { id: '4', n: 3 },
    ];
    expect(sortRows(rows, 'n', 'ascending').map((r) => r.id)).toEqual(['3', '1', '4', '2']);
    expect(sortRows(rows, 'n', 'descending').map((r) => r.id)).toEqual(['1', '4', '3', '2']);
    expect(compareValues('item 2', 'item 10')).toBeLessThan(0);
  });

  it('filters by what each cell shows, ignoring case and accents', () => {
    const rows: TableRow[] = [{ id: '1', name: 'Émile' }, { id: '2', name: 'Atlas' }];
    expect(filterRows(rows, [{ key: 'name', label: 'Name' }], 'emi').map((r) => r.id)).toEqual(['1']);
    expect(filterRows(rows, [{ key: 'name', label: 'Name' }], '  ')).toHaveLength(2);
  });
});

describe('pf-table', () => {
  it('keeps its table in the server HTML', () => {
    expect(renderToString(<pf-table><table><tbody><tr><td>A</td></tr></tbody></table></pf-table>)).toBe(
      '<pf-table><table><tbody><tr><td>A</td></tr></tbody></table></pf-table>',
    );
  });

  it('draws the table with the caption and the cells as written', async () => {
    const { el, root, names } = await mount();
    expect(root.querySelector('caption')!.textContent).toBe('Releases');
    expect(names()).toEqual(['Atlas', 'Beacon', 'Cobalt', 'Émile']);
    // Each cell shows a copy of the page's content, slotted from the element's light DOM so the page's styles apply.
    const slot = root.querySelector('tbody td slot') as HTMLSlotElement;
    const copy = slot.assignedElements()[0] as HTMLElement;
    expect(copy.parentElement).toBe(el);
    expect(copy.querySelector('a')!.getAttribute('href')).toBe('#a');
    expect(root.querySelector('.scroll')!.getAttribute('aria-label')).toBe('Releases');
    // Numbers line up at the end.
    expect(root.querySelector('tbody td:nth-child(3)')!.getAttribute('data-align')).toBe('end');
    // The page's own table stays put.
    expect(document.querySelector('pf-table > table tbody a')).not.toBeNull();
  });

  it('sorts by a heading: ascending, descending, then as written', async () => {
    const { el, names, header, sortBy } = await mount();
    const onSort = vi.fn();
    el.addEventListener('pf-sort', (e) => onSort((e as CustomEvent).detail));
    await sortBy('Users');
    expect(names()).toEqual(['Beacon', 'Atlas', 'Cobalt', 'Émile']);
    expect(header('Users').getAttribute('aria-sort')).toBe('ascending');
    expect(onSort).toHaveBeenLastCalledWith({ key: 'users', direction: 'ascending' });
    await sortBy('Users');
    expect(names()).toEqual(['Cobalt', 'Atlas', 'Beacon', 'Émile']);
    expect(header('Users').getAttribute('aria-sort')).toBe('descending');
    await sortBy('Users');
    expect(names()).toEqual(['Atlas', 'Beacon', 'Cobalt', 'Émile']);
    expect(header('Users').hasAttribute('aria-sort')).toBe(false);
    expect(onSort).toHaveBeenLastCalledWith({ key: 'users', direction: null });
    await sortBy('Released');
    expect(names()).toEqual(['Cobalt', 'Atlas', 'Beacon', 'Émile']);
    expect(el.getAttribute('sort-key')).toBe('released');
    expect(header('Notes').querySelector('button')).toBeNull();
  });

  it('starts sorted from its attributes', async () => {
    const { names } = await mount('sort-key="name" sort-direction="descending"');
    expect(names()).toEqual(['Émile', 'Cobalt', 'Beacon', 'Atlas']);
  });

  it('filters from its field and says how many rows are left', async () => {
    const { el, root, names } = await mount('searchable');
    const input = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(input.closest('label')!.textContent).toContain('Filter rows');
    const onFilter = vi.fn();
    el.addEventListener('pf-filter', (e) => onFilter((e as CustomEvent).detail));
    input.value = 'platform';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(names()).toEqual(['Beacon', 'Émile']);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('2 rows');
    expect(onFilter).toHaveBeenCalledWith({ filter: 'platform' });
    el.filter = 'nothing like it';
    await el.updateComplete;
    expect(root.querySelector('tbody .empty')!.textContent).toContain('No rows to show');
  });

  it('selects rows with checkboxes, and the page at once', async () => {
    const { el, root } = await mount('selection="multiple"');
    const onChange = vi.fn();
    el.addEventListener('pf-selection-change', (e) => onChange((e as CustomEvent).detail));
    const boxes = () => [...root.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')];
    expect(boxes()[0].getAttribute('aria-label')).toBe('Select Atlas');
    boxes()[1].click();
    await el.updateComplete;
    expect(onChange).toHaveBeenLastCalledWith({ selected: ['b'], scope: 'explicit', excluded: [], count: 1, countIsEstimate: false });
    expect(root.querySelector('tr[data-id="b"]')!.getAttribute('aria-selected')).toBe('true');
    const all = root.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
    expect(all.indeterminate).toBe(true);
    all.click();
    await el.updateComplete;
    expect(el.selected.sort()).toEqual(['a', 'b', 'c', 'd']);
    all.click();
    await el.updateComplete;
    expect(el.selected).toEqual([]);
  });

  it('selects one row with radios', async () => {
    const { el, root } = await mount('selection="single"');
    const radios = [...root.querySelectorAll<HTMLInputElement>('tbody input[type="radio"]')];
    radios[2].click();
    await el.updateComplete;
    radios[0].click();
    await el.updateComplete;
    expect(el.selected).toEqual(['a']);
    expect(root.querySelector('thead input')).toBeNull();
  });

  it('pages the rows', async () => {
    const { el, root, names, sortBy } = await mount('page-size="3"');
    const onPage = vi.fn();
    el.addEventListener('pf-page', (e) => onPage((e as CustomEvent).detail));
    expect(names()).toEqual(['Atlas', 'Beacon', 'Cobalt']);
    expect(root.querySelector('.range')!.textContent).toBe('1–3 of 4');
    const [prev, next] = root.querySelectorAll<HTMLButtonElement>('.pager button');
    expect(prev.disabled).toBe(true);
    next.click();
    await el.updateComplete;
    expect(names()).toEqual(['Émile']);
    expect(onPage).toHaveBeenCalledWith({ page: 2 });
    expect(root.querySelector('.range')!.textContent).toBe('4–4 of 4');
    expect(root.querySelector('tbody tr')!.getAttribute('aria-rowindex')).toBe('5');
    // Sorting goes back to the first page.
    await sortBy('Name');
    expect(el.page).toBe(1);
  });

  it('shows rows set from script, formatted', async () => {
    const { el, names, root } = await mount();
    el.columns = [{ key: 'name', label: 'Name' }, { key: 'n', label: 'N' }];
    el.rows = [{ id: 'x', name: 'Zed', n: 1200 }, { id: 'y', name: 'Amy', n: 5 }];
    await el.updateComplete;
    expect(names()).toEqual(['Zed', 'Amy']);
    expect(shown(root.querySelector('tbody td:nth-child(2)'))).toBe((1200).toLocaleString());
    expect(el.querySelector('[data-pf-table-cell]')).toBeNull();
  });

  it('draws script cells with a column\'s render, and still sorts by the value', async () => {
    const { el, root } = await mount();
    const render = vi.fn((value: unknown) => {
      const meter = document.createElement('progress');
      meter.max = 100;
      meter.value = value as number;
      meter.textContent = `${value}%`;
      return meter;
    });
    el.columns = [{ key: 'name', label: 'Name' }, { key: 'used', label: 'Used', render }];
    el.rows = [{ id: 'x', name: 'Zed', used: 80 }, { id: 'y', name: 'Amy', used: 5 }];
    el.sortKey = 'used';
    el.sortDirection = 'ascending';
    await el.updateComplete;
    const meters = [...root.querySelectorAll('tbody progress')] as HTMLProgressElement[];
    expect(meters.map((m) => m.value)).toEqual([5, 80]);
    expect(render).toHaveBeenCalledWith(80, expect.objectContaining({ id: 'x' }));
  });

  it('takes a data object: ids from row-id-field, total, and cells drawn by elements from plain config', async () => {
    customElements.define('x-cell', class extends HTMLElement { static cellValue = 'level'; level?: unknown; note?: unknown });
    const { el, root } = await mount();
    el.setAttribute('row-id-field', '_id');
    el.manual = true;
    el.columns = [
      { key: 'name', label: 'Name' },
      { key: 'level', label: 'Level', cell: 'x-cell', cellProps: { 'data-kind': 'meter', tone: 'calm' }, cellFields: { note: 'name' } },
    ];
    el.data = { items: [{ _id: 'a1', name: 'Zed', level: 3 }, { _id: 'b2', name: 'Amy', level: 9 }], total: 40 };
    await el.updateComplete;
    expect(el.rows.map((r) => r.id)).toEqual(['a1', 'b2']);
    expect(el.total).toBe(40);
    const cells = [...root.querySelectorAll('tbody x-cell')] as (HTMLElement & Record<string, unknown>)[];
    expect(cells.map((c) => c.level)).toEqual([3, 9]);
    expect(cells[0].note).toBe('Zed');
    expect(cells[0].tone).toBe('calm');
    expect(cells[0].getAttribute('data-kind')).toBe('meter');
    // The same elements are updated, not recreated, when the data changes.
    el.data = { items: [{ _id: 'a1', name: 'Zed', level: 5 }], total: 40 };
    await el.updateComplete;
    expect(root.querySelector('tbody x-cell')).toBe(cells[0]);
    expect(cells[0].level).toBe(5);
  });

  it('gives items without an id their index', () => {
    expect(rowsFromItems([{ name: 'a' }, { id: 7, name: 'b' }]).map((r) => r.id)).toEqual(['0', '7']);
  });

  it('leaves sorting, filtering and paging to the page with manual', async () => {
    const { el, root, names, sortBy } = await mount('manual page-size="2" total="10"');
    await sortBy('Name');
    expect(names()).toEqual(['Atlas', 'Beacon', 'Cobalt', 'Émile']);
    expect(root.querySelector('.pager span')!.textContent).toBe('Page 1 of 5');
    expect(el.sortDirection).toBe('ascending');
  });

  it('reads the table again when the page changes it', async () => {
    const { el, names } = await mount();
    const row = document.createElement('tr');
    row.dataset.id = 'e';
    row.innerHTML = '<td>Ember</td><td>Design</td><td>9</td><td>2026-05-28</td><td>v</td>';
    el.querySelector('tbody')!.append(row);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(names()).toEqual(['Atlas', 'Beacon', 'Cobalt', 'Émile', 'Ember']);
  });
});

describe('pf-table cell copies', () => {
  it('replaces its copies when the page changes a cell, and leaves the page\'s table alone', async () => {
    const { el } = await mount();
    const before = el.querySelectorAll('[data-pf-table-cell]').length;
    expect(before).toBe(20);
    el.querySelector('tbody td')!.textContent = 'Aurora';
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(el.querySelectorAll('[data-pf-table-cell]').length).toBe(before);
    expect(el.querySelector('[data-pf-table-cell]')!.textContent).toBe('Aurora');
    expect(el.querySelector(':scope > table tbody td')!.textContent).toBe('Aurora');
  });
});

describe('pf-table columns, export and page sizes', () => {
  /** The page's table is read once its children are in (a tick later in happy-dom). */
  const settle = async (el: PfTable) => {
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
  };
  const headings = (el: PfTable) => [...el.shadowRoot!.querySelectorAll('thead th')].map((th) => th.textContent?.trim());

  it('hides and reorders columns from attributes', async () => {
    document.body.innerHTML = `<pf-table hidden-columns="owner, notes" column-order="users,name">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    expect(headings(el)).toEqual(['Users', 'Name', 'Released']);
  });

  it('shows, hides and moves columns from the manager, keeping one shown', async () => {
    document.body.innerHTML = `<pf-table column-manager>${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    const changes: unknown[] = [];
    el.addEventListener('pf-columns-change', (e) => changes.push((e as CustomEvent).detail));
    const panel = el.shadowRoot!.querySelector('#columns-panel')!;
    const box = (i: number) => panel.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[i];
    box(1).checked = false;
    box(1).dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(headings(el)).toEqual(['Name', 'Users', 'Released', 'Notes']);
    expect(changes.at(-1)).toMatchObject({ hidden: ['owner'] });
    // Past the hidden Owner column (the panel lists it), then past Name.
    panel.querySelector<HTMLButtonElement>('[aria-label="Move Users up"]')!.click();
    await el.updateComplete;
    expect(changes.at(-1)).toMatchObject({ order: ['name', 'users', 'owner', 'released', 'notes'] });
    panel.querySelector<HTMLButtonElement>('[aria-label="Move Users up"]')!.click();
    await el.updateComplete;
    expect(headings(el)).toEqual(['Users', 'Name', 'Released', 'Notes']);
    el.hiddenColumns = ['name', 'owner', 'released', 'notes'];
    await el.updateComplete;
    expect(panel.querySelector<HTMLInputElement>('li:has([aria-label="Move Users up"]) input')!.disabled).toBe(true);
    panel.querySelector<HTMLButtonElement>('.item')!.click();
    await el.updateComplete;
    expect(headings(el)).toEqual(['Name', 'Owner', 'Users', 'Released', 'Notes']);
  });

  it('exports the matching rows in the columns shown, and the page can take over', async () => {
    document.body.innerHTML = `<pf-table export="csv" hidden-columns="notes,released,users">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    el.filter = 'platform';
    await settle(el);
    let detail: { format: string; columns: { key: string }[]; rows: TableRow[] } | undefined;
    el.addEventListener('pf-export', (e) => { detail = (e as CustomEvent).detail; e.preventDefault(); });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click');
    el.shadowRoot!.querySelector<HTMLButtonElement>('.tool')!.click();
    expect(detail?.format).toBe('csv');
    expect(detail?.columns.map((c) => c.key)).toEqual(['name', 'owner']);
    expect(detail?.rows.map((r) => r.id)).toEqual(['b', 'd']);
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });

  it('writes CSV with quotes where needed', () => {
    const csv = toCsv(
      [{ key: 'name', label: 'Name' }, { key: 'n', label: 'Count', type: 'number' }, { key: 'd', label: 'Day', type: 'date' }],
      [{ id: '1', name: 'Atlas, "the first"', n: 1200.5, d: Date.UTC(2026, 2, 14) }, { id: '2', name: 'Beacon', n: null, d: null }],
    );
    expect(csv).toBe('Name,Count,Day\r\n"Atlas, ""the first""",1200.5,2026-03-14\r\nBeacon,,\r\n');
  });

  it('offers page sizes and fires pf-page-size', async () => {
    document.body.innerHTML = `<pf-table page-size="2" page-sizes="2, 10">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    el.page = 2;
    await el.updateComplete;
    const sizes: number[] = [];
    el.addEventListener('pf-page-size', (e) => sizes.push((e as CustomEvent).detail.pageSize));
    const select = el.shadowRoot!.querySelector('select')!;
    expect([...select.options].map((o) => o.value)).toEqual(['2', '10']);
    select.value = '10';
    select.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(sizes).toEqual([10]);
    expect(el.page).toBe(1);
    expect(el.shadowRoot!.querySelectorAll('tbody tr')).toHaveLength(4);
  });
});

describe('pf-table column widths and pinning', () => {
  const settle = async (el: PfTable) => {
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
  };

  it('reads widths from the markup and lays out by them', async () => {
    document.body.innerHTML = `<pf-table resizable><table><thead><tr><th data-width="200" data-min-width="80">Name</th><th>Owner</th></tr></thead>
      <tbody><tr><td>Atlas</td><td>Design</td></tr></tbody></table></pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    const root = el.shadowRoot!;
    expect(root.querySelector('table')!.classList.contains('fixed')).toBe(true);
    expect(root.querySelector<HTMLElement>('col')!.style.width).toBe('200px');
    const handle = root.querySelector<HTMLElement>('[role="separator"][aria-label="Resize Name"]')!;
    expect(handle.getAttribute('aria-valuenow')).toBe('200');
    expect(handle.getAttribute('aria-valuemin')).toBe('80');
  });

  it('resizes with the keys, never below the minimum, and back to auto', async () => {
    document.body.innerHTML = `<pf-table resizable>${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    const widths: unknown[] = [];
    el.addEventListener('pf-column-resize', (e) => widths.push((e as CustomEvent).detail));
    const handle = () => el.shadowRoot!.querySelector<HTMLElement>('[aria-label="Resize Name"]')!;
    el.columnWidths = { name: 120 };
    await el.updateComplete;
    handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await el.updateComplete;
    expect(el.columnWidths.name).toBe(136);
    handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
    await el.updateComplete;
    expect(el.columnWidths.name).toBe(72);
    handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await el.updateComplete;
    expect(el.columnWidths.name).toBe(48);
    handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await el.updateComplete;
    expect(el.columnWidths.name).toBeUndefined();
    expect(widths).toEqual([{ key: 'name', width: 136 }, { key: 'name', width: 72 }, { key: 'name', width: 48 }, { key: 'name', width: null }]);
    expect(el.shadowRoot!.querySelector('[role="status"]')!.textContent).toBe('Name fits its content');
  });

  it('pins the selection column and the leading columns', async () => {
    document.body.innerHTML = `<pf-table selection="multiple" pinned-columns="1">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    const header = [...el.shadowRoot!.querySelectorAll('thead th')];
    expect(header.map((th) => th.classList.contains('pinned'))).toEqual([true, true, false, false, false, false]);
    expect(header[1].classList.contains('edge')).toBe(true);
    const cells = [...el.shadowRoot!.querySelectorAll('tbody tr:first-child > td')];
    expect(cells.filter((td) => td.classList.contains('pinned'))).toHaveLength(2);
  });
});

describe('pf-table selecting every match', () => {
  const settle = async (el: PfTable) => {
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
  };
  const bar = (el: PfTable) => el.shadowRoot!.querySelector<HTMLElement>('.bar')!;
  const barButton = (el: PfTable, name: RegExp) => [...bar(el).querySelectorAll('button')].find((b) => name.test(b.textContent!))!;
  const pageBox = (el: PfTable) => el.shadowRoot!.querySelector<HTMLInputElement>('thead input')!;

  it('offers every match once the page is selected, client-side', async () => {
    document.body.innerHTML = `<pf-table selection="multiple" page-size="2" row-noun="release" row-noun-plural="releases">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await settle(el);
    expect(bar(el).hidden).toBe(true);
    pageBox(el).click();
    await el.updateComplete;
    expect(el.selected).toEqual(['a', 'b']);
    expect(bar(el).textContent).toContain('2 releases selected');
    barButton(el, /Select all 4 releases/).click();
    await el.updateComplete;
    expect(el.getSelection()).toMatchObject({ scope: 'all-matching', selected: ['a', 'b', 'c', 'd'], count: 4 });
    expect(bar(el).textContent).toContain('All 4 releases selected');
    barButton(el, /Clear selection/).click();
    await el.updateComplete;
    expect(el.getSelection()).toMatchObject({ scope: 'none', selected: [], count: 0 });
  });

  it('selects the query itself with manual data, tracking rows unticked since', async () => {
    document.body.innerHTML = `<pf-table selection="multiple" manual page-size="2">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    el.total = 40;
    await settle(el);
    const states: unknown[] = [];
    el.addEventListener('pf-selection-change', (e) => states.push((e as CustomEvent).detail));
    // The page holds 4 rows (manual shows what it is given).
    pageBox(el).click();
    await el.updateComplete;
    barButton(el, /Select all 40 rows/).click();
    await el.updateComplete;
    expect(el.getSelection()).toEqual({ scope: 'all-matching', selected: [], excluded: [], count: 40, countIsEstimate: true });
    const rowBox = el.shadowRoot!.querySelector<HTMLInputElement>('tr[data-id="c"] input')!;
    expect(rowBox.checked).toBe(true);
    rowBox.click();
    await el.updateComplete;
    expect(states.at(-1)).toEqual({ scope: 'all-matching', selected: [], excluded: ['c'], count: 39, countIsEstimate: true });
    expect(bar(el).textContent).toContain('39 rows selected');
    // A new query ends it.
    el.searchable = true;
    await el.updateComplete;
    const search = el.shadowRoot!.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'x';
    search.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect(el.getSelection().scope).toBe('none');
  });

  it('skips rows that cannot be selected', async () => {
    document.body.innerHTML = `<pf-table selection="multiple">${TABLE}</pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    el.rowSelectable = (row) => row.owner !== 'Platform';
    await settle(el);
    expect(el.shadowRoot!.querySelector<HTMLInputElement>('tr[data-id="b"] input')!.disabled).toBe(true);
    pageBox(el).click();
    await el.updateComplete;
    expect(el.selected).toEqual(['a', 'c']);
    expect(pageBox(el).checked).toBe(true);
  });
});
