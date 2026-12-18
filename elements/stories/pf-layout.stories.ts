import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-layout.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Layout' };
export default meta;
type Story = StoryObj;

const box = 'border:1px dashed color-mix(in srgb,currentColor 30%,transparent);height:24rem';
const lines = (n: number) => Array.from({ length: n }, (_, i) => html`<p style="margin:.5rem 1rem">Row ${i + 1}</p>`);

export const MasterDetail: Story = {
  render: () => html`<div style=${box}><div class="pf-layout pf-layout--master-detail">
    <nav class="pf-layout__master" aria-label="Devices">${lines(30)}</nav>
    <section class="pf-layout__detail"><h2 style="margin:1rem">Detail</h2>${lines(40)}</section>
  </div></div>`,
};
export const Tabset: Story = {
  render: () => html`<div style=${box}><div class="pf-layout pf-layout--tabset" style="height:100%">
    <div class="pf-layout__nav" style="border-bottom:1px solid color-mix(in srgb,currentColor 15%,transparent);padding:.5rem 1rem">Overview · Clients · Settings</div>
    <div class="pf-layout__content">${lines(30)}</div>
  </div></div>`,
};
export const Content: Story = {
  render: () => html`<div class="pf-layout pf-layout--content"><div class="pf-layout__content" style="background:color-mix(in srgb,currentColor 5%,transparent)"><h2>Centred column</h2><p>The content template centres a column of at most 48rem.</p></div></div>`,
};
