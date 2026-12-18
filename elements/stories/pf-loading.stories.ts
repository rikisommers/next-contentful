import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-loading.css`, loaded by the preview). */
const meta: Meta = { title: 'Feedback/Loading' };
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

export const Spinner: Story = {
  render: () => html`<div style="display:flex;gap:1rem;align-items:center">
  <span class="pf-spinner pf-spinner--sm" role="status"><span class="pf-visually-hidden">Loading</span></span>
  <span class="pf-spinner" role="status"><span class="pf-visually-hidden">Loading</span></span>
  <span class="pf-spinner pf-spinner--lg" role="status"><span class="pf-visually-hidden">Loading</span></span>
</div>`,
};
export const Loaders: Story = {
  render: () => html`<div style="display:grid;gap:1rem">
    ${['', '--secondary', '--current', '--error'].map((tone) => html`<div style="align-items:center;display:flex;gap:1.5rem">
      <span class="pf-spinner ${tone ? `pf-spinner${tone}` : ''}" role="status"><span class="pf-visually-hidden">Loading</span></span>
      <span class="pf-dots ${tone ? `pf-dots${tone}` : ''}" role="status"><i></i><i></i><i></i><span class="pf-visually-hidden">Loading</span></span>
      <span class="pf-dots pf-dots--typing ${tone ? `pf-dots${tone}` : ''}" role="status"><i></i><i></i><i></i><span class="pf-visually-hidden">Typing</span></span>
      <span class="pf-wave ${tone ? `pf-wave${tone}` : ''}" role="status"><i></i><i></i><i></i><i></i><span class="pf-visually-hidden">Loading</span></span>
      <span>${tone || 'default'}</span></div>`)}
    <span class="pf-loading"><span class="pf-dots pf-dots--sm" aria-hidden="true"><i></i><i></i><i></i></span><span role="status">Fetching devices…</span></span>
  </div>`,
};
