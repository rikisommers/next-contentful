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
export const Vertical: Story = {
  render: () => html`<pf-control-group direction="vertical" label="Zoom">
    <button type="button">Zoom in</button><button type="button">Reset</button><button type="button">Zoom out</button>
  </pf-control-group>`,
};
export const NativeControls: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
    <pf-control-group label="Search"><input data-grow type="search" aria-label="Search"><button type="submit">Go</button></pf-control-group>
    <pf-control-group label="Align"><button type="button" aria-pressed="true">Left</button><button type="button" aria-pressed="false">Centre</button><button type="button" aria-pressed="false">Right</button></pf-control-group>
  </div>`,
};
