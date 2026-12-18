import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-relative-time';

interface TimeArgs { minutesAgo: number; format: 'auto' | 'relative' | 'date'; threshold: number }

const meta: Meta<TimeArgs> = {
  title: 'Feedback/Relative time',
  component: 'pf-relative-time',
  args: { minutesAgo: 90, format: 'auto', threshold: 30 },
  argTypes: { format: { control: 'inline-radio', options: ['auto', 'relative', 'date'] } },
  render: (a) => {
    const date = new Date(Date.now() - a.minutesAgo * 60_000);
    return html`<p>Updated <pf-relative-time format=${a.format} threshold=${a.threshold}><time datetime=${date.toISOString()}>${date.toDateString()}</time></pf-relative-time></p>`;
  },
};
export default meta;
type Story = StoryObj<TimeArgs>;

export const Default: Story = {};
export const DaysAgo: Story = { args: { minutesAgo: 60 * 24 * 3 } };
export const PastThreshold: Story = { args: { minutesAgo: 60 * 24 * 90 } };
export const AlwaysDate: Story = { args: { format: 'date' } };
export const PinnedInterval: Story = {
  render: () => html`<p>Checked <pf-relative-time .datetime=${Date.now() - 30_000} update-interval="1000">recently</pf-relative-time></p>`,
};
