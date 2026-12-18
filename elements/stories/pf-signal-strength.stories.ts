import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-signal-strength';

interface SignalArgs { rssi: number; variant: 'status' | 'mono'; size: 'sm' | 'md' | 'lg'; showValue: boolean }

const meta: Meta<SignalArgs> = {
  title: 'Feedback/Signal strength',
  component: 'pf-signal-strength',
  args: { rssi: -62, variant: 'status', size: 'md', showValue: true },
  argTypes: {
    rssi: { control: { type: 'range', min: -100, max: -30 } },
    variant: { control: 'inline-radio', options: ['status', 'mono'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  render: (a) => html`<pf-signal-strength rssi=${a.rssi} variant=${a.variant} size=${a.size} ?show-value=${a.showValue}></pf-signal-strength>`,
};
export default meta;
type Story = StoryObj<SignalArgs>;

export const Default: Story = {};
export const Levels: Story = {
  render: () => html`<div style="display:grid;gap:.5rem">
    ${[-50, -62, -70, -80, -95].map((rssi) => html`<pf-signal-strength rssi=${rssi} show-value></pf-signal-strength>`)}
    <pf-signal-strength></pf-signal-strength>
  </div>`,
};
export const Mono: Story = { args: { variant: 'mono' } };
export const WithText: Story = { render: () => html`<pf-signal-strength rssi="-58" size="lg">Office AP</pf-signal-strength>` };
