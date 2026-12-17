import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-control-group';
import '../components/pf-button';
import '../components/pf-input';
import '../components/pf-input-number';
import '../components/pf-search';
import '../components/pf-select';
import '../components/pf-menu';

interface GroupArgs { direction: 'horizontal' | 'vertical'; label: string }

const meta: Meta<GroupArgs> = {
  title: 'Layout/Control group',
  component: 'pf-control-group',
  args: { direction: 'horizontal', label: 'Actions' },
  argTypes: { direction: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  render: (a) => html`<pf-control-group direction=${a.direction} label=${a.label}>
    <pf-button variant="secondary">Copy</pf-button><pf-button variant="secondary">Paste</pf-button><pf-button variant="secondary">Delete</pf-button>
  </pf-control-group>`,
};
export default meta;
type Story = StoryObj<GroupArgs>;

export const Default: Story = {};
export const Vertical: Story = { args: { direction: 'vertical', label: 'Zoom' } };
export const InputAndButton: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:28rem">
    <pf-control-group label="Search"><pf-search data-grow label="Search" hide-label></pf-search><pf-button>Go</pf-button></pf-control-group>
    <pf-control-group label="Address"><pf-select label="Scheme" hide-label value="https"><option value="https">https://</option><option value="http">http://</option></pf-select><pf-input data-grow label="Host" hide-label placeholder="example.com"></pf-input></pf-control-group>
    <pf-control-group label="Width"><pf-input-number data-grow label="Width" hide-label value="320" hide-buttons></pf-input-number><span data-addon>px</span></pf-control-group>
    <pf-control-group label="Save"><pf-button>Save</pf-button><pf-menu label="More save options"><span slot="trigger" aria-hidden="true">▾</span><pf-menu-item>Save as…</pf-menu-item><pf-menu-item>Save a copy</pf-menu-item></pf-menu></pf-control-group>
  </div>`,
};
export const NativeControls: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
    <pf-control-group label="Search"><input data-grow type="search" aria-label="Search"><button type="submit">Go</button></pf-control-group>
    <pf-control-group label="Align"><button type="button" aria-pressed="true">Left</button><button type="button" aria-pressed="false">Centre</button><button type="button" aria-pressed="false">Right</button></pf-control-group>
  </div>`,
};
