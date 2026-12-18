import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-list-item';
import '../components/pf-badge';

interface ItemArgs { itemTitle: string; itemPrefix: string; subtitle: string; content: string; size: 'xs' | 'sm' | 'md' | 'lg'; selectable: boolean }

const meta: Meta<ItemArgs> = {
  title: 'Layout/List item',
  component: 'pf-list-item',
  args: { itemTitle: 'Office access point 4', itemPrefix: '', subtitle: 'Floor 2', content: '42 clients', size: 'sm', selectable: false },
  argTypes: { size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] } },
  parameters: { actions: { handles: ['click'] } },
  render: (a) => html`<div role="list" style="max-width: 32rem">
    <pf-list-item item-title=${a.itemTitle} item-prefix=${a.itemPrefix || nothing} subtitle=${a.subtitle || nothing} content=${a.content || nothing} size=${a.size} ?selectable=${a.selectable}></pf-list-item>
  </div>`,
};
export default meta;
type Story = StoryObj<ItemArgs>;

export const Default: Story = {};

/** Key and value rows, with badges and icons on the right. */
export const Details: Story = {
  render: () => html`<div role="list" style="max-width: 32rem">
  <pf-list-item item-title="Status"><pf-badge type="success">Online</pf-badge></pf-list-item>
  <pf-list-item item-title="Model" content="Edge router 2"></pf-list-item>
  <pf-list-item item-prefix="IP" item-title="10.0.0.12" subtitle="Office LAN" content="Static"></pf-list-item>
  <pf-list-item item-title="A very long name that is cut with an ellipsis once it passes sixty per cent" content="Value"></pf-list-item>
</div>`,
};

/** Rows that do something: focusable, Enter and Space click. */
export const Selectable: Story = {
  render: () => html`<div role="list" style="max-width: 32rem">
  ${['Atlas', 'Beacon', 'Cobalt'].map((name) => html`<pf-list-item selectable size="md" item-title=${name} subtitle="Project" content="Open"></pf-list-item>`)}
</div>`,
};
