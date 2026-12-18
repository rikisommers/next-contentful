import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-truncate';

const dot = html`<svg slot="start" width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="currentColor" /></svg>`;

const meta: Meta<{ text: string; width: number }> = {
  title: 'Utilities/Truncate',
  component: 'pf-truncate',
  args: { text: 'Office access point on the third floor, east wing', width: 200 },
  argTypes: { width: { control: { type: 'range', min: 80, max: 480, step: 10 } } },
  render: (a) => html`<div style="width:${a.width}px;border:1px dashed color-mix(in srgb,currentColor 25%,transparent);padding:.5rem"><pf-truncate>${a.text}</pf-truncate></div>`,
};
export default meta;
type Story = StoryObj<{ text: string; width: number }>;

export const Default: Story = {};
/** An icon before, an image after. */
export const WithIconAndImage: Story = {
  render: (a) => html`<div style="width:${a.width}px"><pf-truncate>${dot}${a.text}<img slot="end" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%2394a3b8'/%3E%3C/svg%3E" width="16" height="16" alt="" /></pf-truncate></div>`,
};
