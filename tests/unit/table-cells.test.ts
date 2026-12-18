import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../elements/components/pf-table';
import '../../elements/components/pf-checkbox';
import '../../elements/components/pf-radio';
import '../../elements/components/pf-health-dot';
import '../../elements/components/pf-badge';
import type { PfTable } from '../../elements/components/pf-table';
import { fill, mapped } from '../../elements/components/table-cells';
import type { TableColumn, TableRow } from '../../elements/components/table-data';

afterEach(() => document.body.replaceChildren());

type Props = Record<string, unknown>;

const ROWS: TableRow[] = [
  { id: 'a', name: 'Atlas', state: 'up', on: true, locked: false, tags: ['web', 'api'], note: '' },
  { id: 'b', name: 'Beacon', state: 'down', on: false, locked: true, tags: [], note: 'Check' },
  { id: 'c', name: 'Cobalt', state: 'odd', on: false, locked: false, tags: ['db'], note: null },
];

const mount = async (columns: TableColumn[], rows: TableRow[] = ROWS, attrs = '') => {
  document.body.innerHTML = `<pf-table ${attrs}></pf-table>`;
  const el = document.querySelector('pf-table') as PfTable;
  el.columns = columns;
  el.rows = rows;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const cells = (key: string) => [...root.querySelectorAll(`tbody td[data-key="${key}"]`)];
  // The cell module loads the first time a column needs it.
  const ready = (selector: string) => vi.waitFor(() => expect(root.querySelector(selector)).not.toBeNull());
  const events: CustomEvent[] = [];
  for (const type of ['pf-cell-change', 'pf-cell-action', 'pf-change']) el.addEventListener(type, (e) => events.push(e as CustomEvent));
  return { el, root, cells, ready, events };
};

describe('table cell helpers', () => {
  it('fills templates from the value and the row, encoding for links', () => {
    const row = { id: 'x 1', name: 'Atlas', tags: ['a', 'b'] };
    expect(fill('{value} ms', row, 12)).toBe('12 ms');
    expect(fill('{name}: {tags}', row, null)).toBe('Atlas: a, b');
    expect(fill('/hosts/{id}', row, null, true)).toBe('/hosts/x%201');
    expect(fill('{missing}', row, 1)).toBe('');
  });

  it('maps values, with * for any other', () => {
    const column = { key: 'state', label: 'State', cellMap: { up: 'good', '*': 'unknown' } };
    expect(mapped(column, 'up')).toBe('good');
    expect(mapped(column, 'sideways')).toBe('unknown');
    expect(mapped({ key: 'n', label: 'N', cellMap: { 1: 'one' } }, 2)).toBe(2);
    expect(mapped({ key: 'n', label: 'N' }, 2)).toBe(2);
  });
});

describe('pf-table cells from plain data', () => {
  it('shows an empty value as a muted dash and joins lists', async () => {
    const { cells } = await mount([{ key: 'name', label: 'Name' }, { key: 'tags', label: 'Tags' }, { key: 'note', label: 'Note' }]);
    expect(cells('tags').map((td) => td.textContent?.trim())).toEqual(['web, api', '—No value', 'db']);
    expect(cells('note')[0]!.querySelector('.none [aria-hidden="true"]')?.textContent).toBe('—');
    expect(cells('note')[1]!.textContent?.trim()).toBe('Check');
    expect(cells('note')[2]!.querySelector('.none')).not.toBeNull();
  });

  it('uses each element’s own value property, and maps values to it or to several properties', async () => {
    const { root, ready } = await mount([
      { key: 'name', label: 'Name' },
      { key: 'state', label: 'Health', cell: 'pf-health-dot', cellMap: { up: 'good', down: 'critical', '*': 'unknown' } },
      { key: 'on', label: 'Status', cell: 'pf-badge', cellMap: { true: { label: 'Active', type: 'success' }, false: { label: 'Off', plain: true } } },
    ]);
    await ready('pf-badge');
    const dots = [...root.querySelectorAll('pf-health-dot')] as unknown as Props[];
    expect(dots.map((d) => d.status)).toEqual(['good', 'critical', 'unknown']);
    const badges = [...root.querySelectorAll('pf-badge')] as unknown as Props[];
    expect(badges.map((b) => [b.label, b.type, b.plain])).toEqual([['Active', 'success', false], ['Off', 'default', true], ['Off', 'default', true]]);
  });

  it('a mapped cell drops the last value’s properties when its value changes', async () => {
    const column = { key: 'on', label: 'Status', cell: 'pf-badge', cellMap: { true: { label: 'Active', type: 'success' }, false: { label: 'Off', plain: true } } };
    const { el, root, ready } = await mount([{ key: 'name', label: 'Name' }, column], [ROWS[1]!]);
    await ready('pf-badge');
    const badge = root.querySelector('pf-badge') as unknown as Props;
    expect(badge.plain).toBe(true);
    el.rows = [{ ...ROWS[1]!, on: true }];
    await el.updateComplete;
    expect(root.querySelector('pf-badge')).toBe(badge);
    expect([badge.label, badge.type, badge.plain]).toEqual(['Active', 'success', false]);
  });

  it('builds children from config, filled from the row, and fires pf-cell-action from one with an action', async () => {
    const { root, ready, events } = await mount([
      { key: 'name', label: 'Name' },
      {
        key: 'state', label: 'Actions', cell: 'div',
        cellChildren: [
          { tag: 'button', text: 'Restart {name}', action: 'restart', props: { type: 'button' } },
          { tag: 'img', slot: 'start', fields: { alt: 'name' }, props: { width: 16 } },
        ],
      },
    ]);
    await ready('tbody button');
    const buttons = [...root.querySelectorAll('tbody button')] as HTMLButtonElement[];
    expect(buttons.map((b) => b.textContent)).toEqual(['Restart Atlas', 'Restart Beacon', 'Restart Cobalt']);
    expect((root.querySelector('tbody img') as HTMLImageElement).alt).toBe('Atlas');
    buttons[1]!.click();
    const action = events.find((e) => e.type === 'pf-cell-action')!;
    expect(action.detail).toMatchObject({ action: 'restart', key: 'state', row: { id: 'b' } });
  });

  it('text cells: a template, a link and a button', async () => {
    const { root, cells, ready, events } = await mount([
      { key: 'name', label: 'Name', cellHref: '/hosts/{id}' },
      { key: 'state', label: 'State', cellText: '{value} ({name})', cellAction: 'open' },
    ]);
    await ready('tbody a');
    expect(cells('name').map((td) => td.querySelector('a')?.getAttribute('href'))).toEqual(['/hosts/a', '/hosts/b', '/hosts/c']);
    const open = cells('state')[2]!.querySelector('button')!;
    expect(open.textContent).toBe('odd (Cobalt)');
    open.click();
    expect(events.find((e) => e.type === 'pf-cell-action')!.detail).toMatchObject({ action: 'open', key: 'state', row: { id: 'c' } });
    expect(root.querySelector('pf-tooltip')).toBeNull();
  });

  it('a tooltip per cell', async () => {
    const { root, ready } = await mount([{ key: 'name', label: 'Name', cellTooltip: '{name} is {state}' }]);
    await ready('pf-tooltip');
    const tip = root.querySelector('pf-tooltip')!;
    expect(tip.querySelector('[slot="trigger"]')!.textContent).toBe('Atlas');
    expect(tip.lastElementChild!.textContent).toBe('Atlas is up');
  });

  it('writes a control’s change back to the row, names it by column and row, and lets the page refuse it', async () => {
    const { el, root, ready, events } = await mount([
      { key: 'name', label: 'Name' },
      { key: 'on', label: 'Enabled', cell: 'pf-checkbox', cellFields: { disabled: 'locked' } },
    ]);
    await ready('pf-checkbox');
    const boxes = [...root.querySelectorAll('pf-checkbox')] as unknown as Array<HTMLElement & Props>;
    expect([boxes[0]!.label, boxes[0]!.hideLabel, boxes[1]!.disabled]).toEqual(['Enabled, Atlas', true, true]);
    const change = (box: HTMLElement & Props, checked: boolean) => {
      box.checked = checked;
      box.dispatchEvent(new CustomEvent('pf-change', { detail: { checked, value: 'on' }, bubbles: true, composed: true }));
    };
    change(boxes[2]!, true);
    await el.updateComplete;
    expect(el.rows.find((r) => r.id === 'c')!.on).toBe(true);
    const cellChange = events.find((e) => e.type === 'pf-cell-change')!;
    expect(cellChange.detail).toMatchObject({ key: 'on', value: true, previous: false, row: { id: 'c', on: true } });
    // The element's own pf-change stays inside the table.
    expect(events.some((e) => e.type === 'pf-change')).toBe(false);

    el.addEventListener('pf-cell-change', (e) => e.preventDefault(), { once: true });
    change(boxes[0]!, false);
    await el.updateComplete;
    expect(el.rows.find((r) => r.id === 'a')!.on).toBe(true);
    expect(boxes[0]!.checked).toBe(true);
  });

  it('a radio column keeps one row chosen', async () => {
    const rows = ROWS.map((r) => ({ ...r, primary: r.id === 'a' }));
    const { el, root, ready, events } = await mount([{ key: 'name', label: 'Name' }, { key: 'primary', label: 'Primary', cell: 'pf-radio' }], rows);
    await ready('pf-radio');
    const radio = root.querySelectorAll('pf-radio')[1] as unknown as HTMLElement & Props;
    radio.checked = true;
    radio.dispatchEvent(new CustomEvent('pf-change', { detail: { value: '', checked: true }, bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.rows.map((r) => r.primary)).toEqual([false, true, false]);
    const detail = events.find((e) => e.type === 'pf-cell-change')!.detail;
    expect(detail.row.id).toBe('b');
    expect(detail.rows.map((r: TableRow) => r.id)).toEqual(['a', 'b']);
  });

  it('a heading checkbox checks or clears the column for the page’s rows, leaving disabled ones', async () => {
    const { el, root, ready, events } = await mount(
      [{ key: 'name', label: 'Name' }, { key: 'on', label: 'Enabled', cell: 'pf-checkbox', headerCheckbox: true, cellFields: { disabled: 'locked' } }],
      ROWS,
      'page-size="2"',
    );
    await ready('.column-check');
    const head = () => root.querySelector('.column-check') as HTMLInputElement;
    // Page 1: Atlas (on) and Beacon (locked): every open row is checked.
    expect(head().getAttribute('aria-label')).toBe('Check Enabled for every row on this page');
    expect([head().checked, head().indeterminate]).toEqual([true, false]);
    head().click();
    await el.updateComplete;
    expect(el.rows.map((r) => r.on)).toEqual([false, false, false]);
    expect(events.at(-1)!.detail).toMatchObject({ key: 'on', value: false, rows: [{ id: 'a' }] });
    head().click();
    await el.updateComplete;
    expect(el.rows.map((r) => r.on)).toEqual([true, false, false]);
  });

  it('the heading checkbox is mixed when some rows are checked, and disabled when none can be', async () => {
    const rows = ROWS.map((r) => ({ ...r, locked: false }));
    const { el, root, ready } = await mount([{ key: 'name', label: 'Name' }, { key: 'on', label: 'On', cell: 'pf-checkbox', headerCheckbox: true, cellFields: { disabled: 'locked' } }], rows);
    await ready('.column-check');
    const head = root.querySelector('.column-check') as HTMLInputElement;
    expect([head.checked, head.indeterminate]).toEqual([false, true]);
    el.rows = rows.map((r) => ({ ...r, locked: true }));
    await el.updateComplete;
    expect((root.querySelector('.column-check') as HTMLInputElement).disabled).toBe(true);
  });
});
