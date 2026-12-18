import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-table';
import '../components/pf-badge';
import '../components/pf-relative-time';
import '../components/pf-checkbox';
import '../components/pf-radio';
import '../components/pf-health-dot';
import '../components/pf-progress-bar';
import '../components/pf-inline-edit';
import '../components/pf-chip-list';
import '../components/pf-menu';
import '../components/pf-icon';

interface TableArgs { caption: string; selection: 'none' | 'single' | 'multiple'; searchable: boolean; pageSize: number; density: '' | 'compact' | 'comfortable'; striped: boolean }

const ROWS = [
  ['r1', 'Atlas', 'Design system', 1240, 'Live'],
  ['r2', 'Beacon', 'Marketing site', 310, 'Live'],
  ['r3', 'Cobalt', 'Analytics', 5120, 'Beta'],
  ['r4', 'Delta', 'Mobile app', 0, 'Planned'],
  ['r5', 'Ember', 'Checkout', 880, 'Live'],
  ['r6', 'Fjord', 'Data pipeline', 2210, 'Beta'],
  ['r7', 'Garnet', 'Search', 1530, 'Live'],
] as const;

const table = html`<table>
  <caption>Projects</caption>
  <thead><tr><th data-key="name">Name</th><th data-key="area">Area</th><th data-key="users" data-type="number" data-align="end">Users</th><th data-key="status">Status</th></tr></thead>
  <tbody>${ROWS.map(([id, name, area, users, status]) => html`<tr data-id=${id}><td>${name}</td><td>${area}</td><td>${users}</td><td><pf-badge>${status}</pf-badge></td></tr>`)}</tbody>
</table>`;

const meta: Meta<TableArgs> = {
  title: 'Data Tables/Table',
  component: 'pf-table',
  args: { caption: 'Projects', selection: 'none', searchable: false, pageSize: 0, density: '', striped: false },
  argTypes: {
    selection: { control: 'inline-radio', options: ['none', 'single', 'multiple'] },
    density: { control: 'inline-radio', options: ['', 'compact', 'comfortable'] },
  },
  parameters: { actions: { handles: ['pf-sort', 'pf-filter', 'pf-page', 'pf-selection-change', 'pf-columns-change', 'pf-page-size', 'pf-export', 'pf-column-resize'] } },
  render: (a) => html`<pf-table selection=${a.selection} ?searchable=${a.searchable} page-size=${a.pageSize || nothing}
    density=${a.density || nothing} ?striped=${a.striped}>${table}</pf-table>`,
};
export default meta;
type Story = StoryObj<TableArgs>;

export const Default: Story = {};
export const Searchable: Story = { args: { searchable: true } };
export const MultipleSelection: Story = { args: { selection: 'multiple' } };
export const SingleSelection: Story = { args: { selection: 'single' } };
export const Paged: Story = { args: { pageSize: 3 } };
export const PagedSelection: Story = { name: 'Selecting every match', args: { pageSize: 3, selection: 'multiple' } };
export const CompactStriped: Story = { args: { density: 'compact', striped: true } };
export const Toolbar: Story = {
  name: 'Columns, export and page sizes',
  render: () => html`<pf-table searchable column-manager export="csv pdf" hidden-columns="area" page-size="5" page-sizes="5, 10, 25">${table}</pf-table>`,
};
export const ResizableAndPinned: Story = {
  name: 'Resizable and pinned columns',
  render: () => html`<pf-table resizable pinned-columns="1" selection="multiple" style="max-width:28rem">${table}</pf-table>`,
};
/** Rows set from script, with a column's `render` drawing each cell (a meter, a relative date). */
export const ScriptCells: Story = {
  name: 'Cells drawn from script',
  render: () => html`<pf-table caption="Storage" .columns=${[
    { key: 'name', label: 'Volume' },
    { key: 'used', label: 'Used', type: 'number', render: (value: unknown) =>
      html`<span style="display:inline-flex;align-items:center;gap:.5rem"><progress max="100" .value=${value as number} aria-label="${value}% used"></progress><span style="min-width:4ch;text-align:end">${value}%</span></span>` },
    { key: 'checked', label: 'Checked', type: 'date', render: (value: unknown) =>
      html`<pf-relative-time><time datetime=${(value as Date).toISOString()}>${(value as Date).toLocaleDateString()}</time></pf-relative-time>` },
  ]} .rows=${[
    { id: 'a', name: 'Archive', used: 92, checked: new Date(Date.now() - 36e5 * 5) },
    { id: 'b', name: 'Media', used: 41, checked: new Date(Date.now() - 864e5 * 3) },
    { id: 'c', name: 'Scratch', used: 7, checked: new Date(Date.now() - 6e4 * 12) },
  ]}></pf-table>`,
};

const volumes = [
  { _id: 'v1', name: 'Archive', used: 92, checked: '2026-02-01' },
  { _id: 'v2', name: 'Media', used: 41, checked: '2026-03-10' },
  { _id: 'v3', name: 'Scratch', used: 7, checked: '2025-12-24' },
];

/** Way 1: the page writes the rows itself, in a loop. In the server HTML; elements in cells as markup. */
export const RowsFromALoop: Story = {
  name: 'Rows from a loop (markup)',
  render: () => html`<pf-table><table><caption>Volumes</caption>
    <thead><tr><th>Volume</th><th>Used</th><th>Checked</th></tr></thead>
    <tbody>${volumes.map((v) => html`<tr>
      <td>${v.name}</td><td data-value=${v.used}>${v.used}%</td>
      <td data-value=${v.checked}><pf-relative-time datetime=${v.checked} format="date">${v.checked}</pf-relative-time></td>
    </tr>`)}</tbody></table></pf-table>`,
};

/** Way 2: one JSON config object. Columns name the element that draws their cells; the data is `{ items, total }`. */
export const DataObject: Story = {
  name: 'Data object (JSON config)',
  render: () => {
    const config = {
      columns: [
        { key: 'name', label: 'Volume' },
        { key: 'used', label: 'Used', type: 'number' },
        { key: 'checked', label: 'Checked', type: 'date', cell: 'pf-relative-time', cellProps: { format: 'date' } },
      ],
      data: { items: volumes, total: volumes.length },
    };
    return html`<pf-table caption="Volumes" row-id-field="_id" .columns=${config.columns} .data=${config.data}></pf-table>`;
  },
};

const hosts = [
  { id: 'h1', name: 'Atlas', health: 'up', state: 'up', used: 30, size: 120, seen: '2026-12-18T09:30:00Z', tags: ['production', 'web', 'europe'], alerts: true, primary: true },
  { id: 'h2', name: 'Beacon', health: 'down', state: 'down', used: 118, size: 120, seen: '2026-12-17T14:00:00Z', tags: ['staging'], alerts: false, primary: false, locked: true },
  { id: 'h3', name: 'Cobalt', health: 'odd', state: 'n/a', used: 70, size: 80, seen: '2026-11-02T08:15:00Z', tags: [], alerts: false, primary: false },
];

/**
 * Cells from plain data (JSON, no functions): elements named by `cell`, values mapped with `cellMap`,
 * menu items from `cellChildren`, a link from `cellHref`, a tooltip from `cellTooltip`, and a checkbox
 * column with a heading checkbox. Changing a checkbox, radio or name writes it to the row and fires
 * `pf-cell-change`; a menu item fires `pf-cell-action`.
 */
export const CellsFromData: Story = {
  name: 'Cells from data (JSON config)',
  render: () => html`<pf-table caption="Hosts" resizable .columns=${[
    { key: 'name', label: 'Host', cell: 'pf-inline-edit', cellFields: { readonly: 'locked' } },
    { key: 'health', label: 'Health', cell: 'pf-health-dot', cellMap: { up: 'good', down: 'critical', '*': 'unknown' } },
    { key: 'state', label: 'State', cell: 'pf-badge', cellMap: { up: { label: 'Up', type: 'success' }, down: { label: 'Down', type: 'error' }, '*': { label: 'Not monitored', plain: true } } },
    { key: 'used', label: 'Disk', cell: 'pf-progress-bar', cellValue: 'used', cellFields: { total: 'size' }, cellProps: { label: 'Disk', 'show-value': true, thresholds: { warning: 80, error: 95 } }, cellTooltip: '{used} of {size} GB' },
    { key: 'seen', label: 'Last seen', type: 'date', cell: 'pf-relative-time', cellProps: { 'show-date': true } },
    { key: 'tags', label: 'Tags', cell: 'pf-chip-list', cellProps: { overflow: true, readonly: true }, width: 200 },
    { key: 'alerts', label: 'Alerts', cell: 'pf-checkbox', headerCheckbox: true, cellFields: { disabled: 'locked' } },
    { key: 'primary', label: 'Primary', cell: 'pf-radio' },
    { key: 'docs', label: 'Docs', cellText: 'Runbook', cellHref: '#runbook-{id}' },
    {
      key: 'menu', label: 'Actions', sortable: false, cell: 'pf-menu', cellProps: { label: 'Actions', align: 'end' },
      cellChildren: [
        { tag: 'pf-icon', slot: 'trigger', props: { name: 'overflow-menu' } },
        { tag: 'pf-menu-item', text: 'Restart {name}', action: 'restart' },
        { tag: 'pf-menu-item', text: 'Remove', action: 'remove' },
      ],
    },
  ]} .rows=${hosts}></pf-table>`,
};

export const Empty: Story = {
  render: () => html`<pf-table searchable empty-label="No projects yet"><table><caption>Projects</caption>
    <thead><tr><th>Name</th><th>Status</th></tr></thead><tbody></tbody></table></pf-table>`,
};
