import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tabs';

interface TabsArgs { label: string; layout: 'horizontal' | 'vertical'; size: 'sm' | 'md' | 'lg'; fill: boolean }

const meta: Meta<TabsArgs> = {
  title: 'Navigation/Tabs',
  component: 'pf-tabs',
  args: { label: 'Breakpoint', layout: 'horizontal', size: 'sm', fill: false },
  argTypes: {
    layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-tabs label=${a.label} layout=${a.layout} size=${a.size} ?fill=${a.fill}>
    <pf-tab-panel value="sm" label="Small" active>Controls for small screens</pf-tab-panel>
    <pf-tab-panel value="md" label="Medium">Controls for medium screens</pf-tab-panel>
    <pf-tab-panel value="lg" label="Large">Controls for large screens</pf-tab-panel>
    <pf-tab-panel value="xl" label="Extra large" disabled>Not yet</pf-tab-panel>
  </pf-tabs>`,
};
export default meta;
type Story = StoryObj<TabsArgs>;

export const Default: Story = {};
export const Vertical: Story = { args: { layout: 'vertical' } };
export const Fill: Story = { args: { fill: true, size: 'md' } };
