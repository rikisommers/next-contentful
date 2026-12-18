import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-filter-form';
import '../components/pf-table';
import type { FilterGroup } from '../components/filter-tree';

interface FilterFormArgs { label: string; maxDepth: number; submitLabel: string; noCancel: boolean }

const fields = html`
  <option value="name">Name</option>
  <option value="area">Area</option>
  <optgroup label="Status" data-key="status"><option>Live</option><option>Beta</option><option>Planned</option></optgroup>`;

const ACTIVE: FilterGroup = {
  id: 'root',
  logic: 'and',
  children: [
    { id: 'c1', field: 'status', operator: 'is-not', value: 'Planned' },
    { id: 'g1', logic: 'or', children: [
      { id: 'c2', field: 'name', operator: 'contains', value: 'a' },
      { id: 'c3', field: 'area', operator: 'is', value: 'Search' },
    ] },
  ],
};

const meta: Meta<FilterFormArgs> = {
  title: 'Data Tables/Filter form',
  component: 'pf-filter-form',
  args: { label: 'Filters', maxDepth: 3, submitLabel: 'Apply', noCancel: false },
  argTypes: { maxDepth: { control: { type: 'number', min: 1, max: 5 } } },
  parameters: { actions: { handles: ['pf-submit', 'pf-change', 'pf-cancel'] } },
  render: (a) => html`<pf-filter-form label=${a.label} max-depth=${a.maxDepth} submit-label=${a.submitLabel || nothing}
    ?no-cancel=${a.noCancel} style="max-width:44rem">${fields}</pf-filter-form>`,
};
export default meta;
type Story = StoryObj<FilterFormArgs>;

export const Empty: Story = {};
export const WithActiveFilters: Story = {
  render: (a) => html`<pf-filter-form label=${a.label} max-depth=${a.maxDepth} .value=${ACTIVE} style="max-width:44rem">${fields}</pf-filter-form>`,
};
export const FiltersATable: Story = {
  name: 'Filters a table',
  render: () => {
    const apply = (e: CustomEvent<{ filters: FilterGroup }>) => {
      const table = (e.target as HTMLElement).nextElementSibling as HTMLElement & { filters: FilterGroup };
      table.filters = e.detail.filters;
    };
    return html`<div style="display:grid;gap:1rem;max-width:44rem">
      <pf-filter-form no-cancel @pf-submit=${apply}>${fields}</pf-filter-form>
      <pf-table><table><caption>Projects</caption>
        <thead><tr><th data-key="name">Name</th><th data-key="area">Area</th><th data-key="status">Status</th></tr></thead>
        <tbody>${[['Atlas', 'Design system', 'Live'], ['Beacon', 'Marketing site', 'Live'], ['Cobalt', 'Analytics', 'Beta'], ['Delta', 'Mobile app', 'Planned'], ['Garnet', 'Search', 'Live']]
          .map(([n, a, s], i) => html`<tr data-id=${i}><td>${n}</td><td>${a}</td><td>${s}</td></tr>`)}</tbody></table></pf-table>
    </div>`;
  },
};
