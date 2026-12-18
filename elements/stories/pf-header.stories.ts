import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-header.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Header' };
export default meta;
type Story = StoryObj;

export const Page: Story = {
  render: () => html`<header class="pf-header"><div class="pf-header__text"><p class="pf-header__eyebrow">Work</p><h1 class="pf-header__title">Case studies</h1><p class="pf-header__description">Selected projects from the last few years.</p></div><div class="pf-header__actions"><button type="button">Filter</button></div></header>`,
};

export const Section: Story = {
  render: () => html`<header class="pf-header pf-header--section"><div class="pf-header__text"><h2 class="pf-header__title">Related work</h2><p class="pf-header__description">More like this.</p></div></header>`,
};
export const SizesAndSlots: Story = {
  render: () => html`<div style="display:grid;gap:1.5rem">
    ${['h2', 'h4', 'h6'].map((size) => html`<header class="pf-header pf-header--section pf-header--bordered pf-header--${size}">
      <div class="pf-header__text"><div class="pf-header__row">
        <span class="pf-header__prefix">Site</span><h2 class="pf-header__title">Office network</h2><span class="pf-header__suffix"><span class="pf-badge pf-badge--success pf-badge--low">Online</span></span>
      </div><p class="pf-header__description">Size --${size}.</p></div>
      <div class="pf-header__actions"><button type="button" class="pf-button">Edit</button></div>
    </header>`)}
  </div>`,
};
