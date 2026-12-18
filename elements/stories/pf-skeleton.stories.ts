import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-skeleton.css`, loaded by the preview). */
const meta: Meta = { title: 'Feedback/Skeleton' };
export default meta;
type Story = StoryObj;

export const Skeletons: Story = {
  render: () => html`<div aria-busy="true" style="display:grid;gap:.75rem;max-width:24rem">
  <div class="pf-skeleton pf-skeleton--circle" aria-hidden="true"></div>
  <div class="pf-skeleton pf-skeleton--heading" aria-hidden="true"></div>
  <div class="pf-skeleton pf-skeleton--text" aria-hidden="true"></div>
  <div class="pf-skeleton pf-skeleton--text" aria-hidden="true"></div>
  <div class="pf-skeleton pf-skeleton--block" aria-hidden="true"></div>
</div>`,
};
