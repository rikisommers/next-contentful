import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-badge';

type BadgeType = 'default' | 'info' | 'success' | 'warning' | 'error' | 'disabled';
interface BadgeArgs { label: string; type: BadgeType; impact: 'low' | 'high'; size: 'sm' | 'lg'; rounded: boolean }
const TYPES: BadgeType[] = ['default', 'info', 'success', 'warning', 'error', 'disabled'];

const meta: Meta<BadgeArgs> = {
  title: 'Feedback/Badge',
  component: 'pf-badge',
  args: { label: 'Live', type: 'success', impact: 'low', size: 'sm', rounded: false },
  argTypes: {
    type: { control: 'select', options: TYPES },
    impact: { control: 'inline-radio', options: ['low', 'high'] },
    size: { control: 'inline-radio', options: ['sm', 'lg'] },
  },
  render: (a) => html`<pf-badge label=${a.label} type=${a.type} impact=${a.impact} size=${a.size} ?rounded=${a.rounded}></pf-badge>`,
};
export default meta;
type Story = StoryObj<BadgeArgs>;

export const Default: Story = {};
export const Types: Story = {
  render: () => html`<div style="display:grid;gap:.5rem">${(['low', 'high'] as const).map((impact) => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap">${TYPES.map((t) => html`<pf-badge type=${t} impact=${impact} label=${t}></pf-badge>`)}</div>`)}</div>`,
};
export const SizesAndIcon: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;align-items:center"><pf-badge label="Small"></pf-badge><pf-badge size="lg" label="Large"></pf-badge><pf-badge rounded type="success" label="Live"><svg slot="icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="currentColor"/></svg></pf-badge><pf-badge type="info">Slotted text</pf-badge></div>`,
};
/** `plain`: just the words, for values a status column shows without a badge. */
export const Plain: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center"><pf-badge type="success" label="Up"></pf-badge><pf-badge plain label="Not monitored"></pf-badge></div>`,
};
