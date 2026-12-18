import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tabs';
import '../components/pf-badge';

interface TabsArgs { label: string; layout: 'horizontal' | 'vertical'; size: 'sm' | 'md' | 'lg'; variant: 'segmented' | 'line'; fill: boolean; hideNav: boolean }

const meta: Meta<TabsArgs> = {
  title: 'Navigation/Tabs',
  component: 'pf-tabs',
  args: { label: 'Breakpoint', layout: 'horizontal', size: 'sm', variant: 'segmented', fill: false, hideNav: false },
  argTypes: {
    layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['segmented', 'line'] },
  },
  parameters: { actions: { handles: ['pf-change', 'pf-activate'] } },
  render: (a) => html`<pf-tabs label=${a.label} layout=${a.layout} size=${a.size} variant=${a.variant} ?fill=${a.fill} ?hide-nav=${a.hideNav}>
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
export const Line: Story = { args: { variant: 'line', size: 'md' } };
export const LineVertical: Story = { args: { variant: 'line', layout: 'vertical', size: 'md' } };
export const WithCounts: Story = {
  render: () => html`<pf-tabs label="Mail" variant="line" size="md">
    <pf-tab-panel value="inbox" label="Inbox" active>Inbox</pf-tab-panel>
    <pf-tab-panel value="drafts" label="Drafts">Drafts</pf-tab-panel>
    <pf-badge slot="tab-inbox" label="12"></pf-badge>
    <pf-badge slot="tab-drafts" label="2"></pf-badge>
  </pf-tabs>`,
};
export const TabsAsData: Story = {
  render: () => html`<pf-tabs label="Filter" variant="line" .tabs=${[
    { value: 'all', label: 'All' },
    { value: 'open', label: 'Open' },
    { value: 'closed', label: 'Closed', disabled: true },
  ]}><pf-tab-panel value="open">Only the open items.</pf-tab-panel></pf-tabs>`,
};
export const DeferredContent: Story = {
  render: () => html`<pf-tabs label="Reports" @pf-activate=${(e: CustomEvent<{ value: string }>) => {
    const panel = (e.target as HTMLElement).querySelector(`pf-tab-panel[value="${e.detail.value}"]`);
    if (panel) panel.textContent = `Loaded ${e.detail.value} on first view, at ${new Date().toLocaleTimeString()}`;
  }}>
    <pf-tab-panel value="summary" label="Summary" active>The summary.</pf-tab-panel>
    <pf-tab-panel value="detail" label="Detail">Not loaded yet.</pf-tab-panel>
  </pf-tabs>`,
};
export const HiddenNav: Story = { args: { hideNav: true } };
