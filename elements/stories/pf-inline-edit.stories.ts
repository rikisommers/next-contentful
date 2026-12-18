import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-inline-edit';
import '../components/pf-table';

interface InlineEditArgs { label: string; readonly: boolean; required: boolean; maxlength: number; text: string }

const meta: Meta<InlineEditArgs> = {
  title: 'Form Controls/Inline edit',
  component: 'pf-inline-edit',
  args: { label: 'Project name', readonly: false, required: true, maxlength: 40, text: 'Atlas' },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<p>Project: <pf-inline-edit label=${a.label} ?readonly=${a.readonly} ?required=${a.required}
    maxlength=${a.maxlength || nothing}>${a.text}</pf-inline-edit></p>`,
};
export default meta;
type Story = StoryObj<InlineEditArgs>;

export const Default: Story = {};
export const ReadOnly: Story = { args: { readonly: true } };
export const WithValidator: Story = {
  render: () => html`<p>Slug: <pf-inline-edit label="Slug" required
    .validator=${(v: string) => /^[a-z0-9-]+$/.test(v) || 'Lower-case letters, digits and hyphens only'}>atlas-design</pf-inline-edit></p>`,
};
export const InATable: Story = {
  name: 'In a table',
  render: () => {
    // The table shows a copy of each cell: the page updates the source cell, and the table reads it again.
    const save = (e: CustomEvent<{ value: string }>) => {
      const id = (e.target as HTMLElement).dataset.row;
      const source = (e.currentTarget as HTMLElement).querySelector(`tr[data-id="${id}"] pf-inline-edit`);
      if (source) source.textContent = e.detail.value;
    };
    return html`<pf-table @pf-change=${save}><table><caption>Projects</caption>
      <thead><tr><th data-key="name">Name</th><th data-key="owner">Owner</th></tr></thead>
      <tbody>${[['a', 'Atlas', 'Design'], ['b', 'Beacon', 'Platform'], ['c', 'Cobalt', 'Growth']].map(([id, name, owner]) => html`<tr data-id=${id}>
        <td><pf-inline-edit label=${`Name for ${name}`} data-row=${id} required>${name}</pf-inline-edit></td><td>${owner}</td></tr>`)}</tbody>
    </table></pf-table>`;
  },
};
