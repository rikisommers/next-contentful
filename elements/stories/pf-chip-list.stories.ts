import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-chip-list';

interface ChipArgs { size: 'sm' | 'lg'; overflow: boolean; noClearAll: boolean; readonly: boolean; disabled: boolean }

const options = ['Site: Office', 'Status: Online', 'Floor 2', 'Band: 5 GHz', 'Vendor: any', 'Uptime > 1 day'];

const meta: Meta<ChipArgs> = {
  title: 'Utilities/Chip list',
  component: 'pf-chip-list',
  args: { size: 'lg', overflow: false, noClearAll: false, readonly: false, disabled: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'lg'] } },
  parameters: { actions: { handles: ['pf-remove'] } },
  render: (a) => html`<div style="max-width:28rem"><pf-chip-list label="Filters" size=${a.size} ?overflow=${a.overflow} ?no-clear-all=${a.noClearAll}
    ?readonly=${a.readonly} ?disabled=${a.disabled}>${options.map((o) => html`<option>${o}</option>`)}</pf-chip-list></div>`,
};
export default meta;
type Story = StoryObj<ChipArgs>;

export const Default: Story = {};
export const Overflow: Story = { args: { overflow: true, size: 'sm' }, render: (a) => html`<div style="width:18rem;padding-top:6rem"><pf-chip-list label="Tags" overflow size=${a.size} readonly>${options.map((o) => html`<option>${o}</option>`)}</pf-chip-list></div>` };
export const ReadOnly: Story = { args: { readonly: true } };
export const Disabled: Story = { args: { disabled: true } };
export const WithContent: Story = {
  render: () => html`<pf-chip-list label="Filters"><option>Site: Office</option><option>Status: Online</option><a href="#edit" style="font-size:.875rem">Edit filters</a></pf-chip-list>`,
};
