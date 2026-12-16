import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-popover';

interface PopoverArgs { label: string; placement: 'top' | 'right' | 'bottom' | 'left'; hover: boolean }

const meta: Meta<PopoverArgs> = {
  title: 'Overlays/Popover',
  component: 'pf-popover',
  args: { label: 'Kitchen', placement: 'right', hover: false },
  argTypes: { placement: { control: 'inline-radio', options: ['top', 'right', 'bottom', 'left'] } },
  parameters: { actions: { handles: ['pf-toggle'] } },
  render: (a) => html`<div style="padding:6rem"><pf-popover label=${a.label} placement=${a.placement} ?hover=${a.hover}>
    <span slot="trigger">ⓘ</span>
    <p style="margin:0">Kitchen bench, oak, 2.4m.</p>
  </pf-popover></div>`,
};
export default meta;
type Story = StoryObj<PopoverArgs>;

export const Default: Story = {};
export const Hover: Story = { args: { hover: true } };
export const Top: Story = { args: { placement: 'top' } };
