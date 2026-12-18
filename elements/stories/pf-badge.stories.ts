import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-badge.css`, loaded by the preview). */
const meta: Meta = { title: 'Feedback/Badge' };
export default meta;
type Story = StoryObj;

export const Types: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap"><span class="pf-badge">Accent</span><span class="pf-badge pf-badge--info">Info</span><span class="pf-badge pf-badge--success">Success</span><span class="pf-badge pf-badge--warning">Warning</span><span class="pf-badge pf-badge--error">Error</span><span class="pf-badge pf-badge--disabled">Disabled</span></div>`,
};

export const LowImpact: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap"><span class="pf-badge pf-badge--low">Accent</span><span class="pf-badge pf-badge--low pf-badge--info">Info</span><span class="pf-badge pf-badge--low pf-badge--success">Success</span><span class="pf-badge pf-badge--low pf-badge--warning">Warning</span><span class="pf-badge pf-badge--low pf-badge--error">Error</span></div>`,
};

export const SizesAndShapes: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;align-items:center"><span class="pf-badge">Small</span><span class="pf-badge pf-badge--lg">Large</span><span class="pf-badge pf-badge--rounded">Rounded</span><span class="pf-badge pf-badge--low pf-badge--success"><svg class="pf-badge__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="currentColor"/></svg>Live</span></div>`,
};
