import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-card.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Card' };
export default meta;
type Story = StoryObj;

export const Variants: Story = {
  render: () => html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(3,minmax(0,16rem))">
  ${['', 'pf-card--outline', 'pf-card--flat'].map((v) => html`<article class="pf-card ${v}">
    <div class="pf-card__media" style="aspect-ratio:16/9;background:var(--surface2)"></div>
    <div class="pf-card__body"><h3 class="pf-card__title"><a class="pf-card__link" href="#card">${v || 'Default'}</a></h3><p>A short description of the project.</p></div>
    <div class="pf-card__footer"><span class="pf-badge pf-badge--low">Case study</span></div>
  </article>`)}
</div>`,
};
