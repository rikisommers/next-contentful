import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-message';

interface MessageArgs { type: 'default' | 'info' | 'success' | 'warning' | 'error'; impact: 'high' | 'low'; heading: string; dismissible: boolean }

const meta: Meta<MessageArgs> = {
  title: 'Feedback/Message',
  component: 'pf-message',
  args: { type: 'info', impact: 'high', heading: 'New release', dismissible: false },
  argTypes: {
    type: { control: 'inline-radio', options: ['default', 'info', 'success', 'warning', 'error'] },
    impact: { control: 'inline-radio', options: ['high', 'low'] },
  },
  parameters: { actions: { handles: ['pf-close'] } },
  render: (a) => html`<pf-message type=${a.type} impact=${a.impact} heading=${a.heading || nothing} ?dismissible=${a.dismissible}>This project was recently updated.</pf-message>`,
};
export default meta;
type Story = StoryObj<MessageArgs>;

export const Default: Story = {};
export const Types: Story = {
  render: () => html`<div style="display:grid;gap:.75rem">${(['default', 'info', 'success', 'warning', 'error'] as const).map((t) => html`<pf-message type=${t} heading=${t}>A ${t} message.</pf-message>`)}</div>`,
};
export const LowImpact: Story = { args: { impact: 'low' } };
export const Dismissible: Story = { args: { dismissible: true } };
export const ContentProperty: Story = { render: () => html`<pf-message type="success" heading="Saved" .content=${'Set from script with the content property.'}></pf-message>` };
