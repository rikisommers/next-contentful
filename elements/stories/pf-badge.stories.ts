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

/** The CSS classes (`pf-badge.css`), for server HTML. Their default impact is high. */
export const CssTypes: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap"><span class="pf-badge">Accent</span><span class="pf-badge pf-badge--info">Info</span><span class="pf-badge pf-badge--success">Success</span><span class="pf-badge pf-badge--warning">Warning</span><span class="pf-badge pf-badge--error">Error</span><span class="pf-badge pf-badge--disabled">Disabled</span></div>`,
};

export const CssLowImpact: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap"><span class="pf-badge pf-badge--low">Accent</span><span class="pf-badge pf-badge--low pf-badge--info">Info</span><span class="pf-badge pf-badge--low pf-badge--success">Success</span><span class="pf-badge pf-badge--low pf-badge--warning">Warning</span><span class="pf-badge pf-badge--low pf-badge--error">Error</span></div>`,
};

export const CssSizesAndShapes: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;align-items:center"><span class="pf-badge">Small</span><span class="pf-badge pf-badge--lg">Large</span><span class="pf-badge pf-badge--rounded">Rounded</span><span class="pf-badge pf-badge--low pf-badge--success"><svg class="pf-badge__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="currentColor"/></svg>Live</span></div>`,
};
