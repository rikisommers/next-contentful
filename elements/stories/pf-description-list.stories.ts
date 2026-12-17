import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-description-list.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Description list' };
export default meta;
type Story = StoryObj;

export const Rows: Story = {
  render: () => html`<dl class="pf-dl"><div class="pf-dl__item"><dt>Client</dt><dd>Studio</dd></div><div class="pf-dl__item"><dt>Role</dt><dd>Design and build</dd></div><div class="pf-dl__item"><dt>Year</dt><dd>2026</dd></div></dl>`,
};

export const Stacked: Story = {
  render: () => html`<dl class="pf-dl pf-dl--stacked"><div class="pf-dl__item"><dt>Client</dt><dd>Studio</dd></div><div class="pf-dl__item"><dt>Role</dt><dd>Design and build</dd></div></dl>`,
};

export const Grid: Story = {
  render: () => html`<dl class="pf-dl pf-dl--grid"><div class="pf-dl__item"><dt>Client</dt><dd>Studio</dd></div><div class="pf-dl__item"><dt>Role</dt><dd>Design and build</dd></div><div class="pf-dl__item"><dt>Year</dt><dd>2026</dd></div></dl>`,
};
