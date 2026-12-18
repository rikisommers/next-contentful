import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-avatar.css`, loaded by the preview). */
const meta: Meta = { title: 'Decoration/Avatar' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
  <span class="pf-avatar pf-avatar--sm" role="img" aria-label="Ana Lima">AL</span>
  <span class="pf-avatar" role="img" aria-label="Ben Okafor">BO</span>
  <span class="pf-avatar pf-avatar--lg" role="img" aria-label="Cai Jones">CJ</span>
  <span class="pf-avatar pf-avatar--square" role="img" aria-label="Studio">ST</span>
</div>`,
};

export const Group: Story = {
  render: () => html`<div class="pf-avatar-group"><span class="pf-avatar" role="img" aria-label="Ana Lima">AL</span><span class="pf-avatar" role="img" aria-label="Ben Okafor">BO</span><span class="pf-avatar" role="img" aria-label="Cai Jones">CJ</span></div>`,
};
export const Colours: Story = {
  render: () => html`<span class="pf-avatar">RS</span> <span class="pf-avatar pf-avatar--secondary">AB</span> <span class="pf-avatar pf-avatar--muted">CD</span>`,
};
