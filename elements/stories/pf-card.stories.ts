import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-card';

interface CardArgs {
  cardTitle: string; subtitle: string; titleSize: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'; href: string; shadow: 'none' | 'sm' | 'lg';
  variant: 'filled' | 'outline'; flush: boolean; overflowContent: boolean;
}

const meta: Meta<CardArgs> = {
  title: 'Layout/Card',
  component: 'pf-card',
  args: { cardTitle: 'Design system', subtitle: '2025', titleSize: 'h4', href: '', shadow: 'none', variant: 'filled', flush: false, overflowContent: false },
  argTypes: {
    titleSize: { control: 'inline-radio', options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] },
    shadow: { control: 'inline-radio', options: ['none', 'sm', 'lg'] },
    variant: { control: 'inline-radio', options: ['filled', 'outline'] },
  },
  render: (a) => html`<pf-card style="max-width: 20rem" card-title=${a.cardTitle} subtitle=${a.subtitle || nothing} title-size=${a.titleSize}
    href=${a.href || nothing} shadow=${a.shadow} variant=${a.variant} ?flush=${a.flush} ?overflow-content=${a.overflowContent}>
    <p style="margin:0">Tokens, components and a token editor.</p>
    <span slot="card-footer" class="pf-badge pf-badge--low">Case study</span>
  </pf-card>`,
};
export default meta;
type Story = StoryObj<CardArgs>;

export const Default: Story = {};
export const Linked: Story = {
  args: { href: '#card', shadow: 'sm' },
  render: (a) => html`<pf-card style="max-width: 20rem" card-title=${a.cardTitle} subtitle=${a.subtitle} href=${a.href} shadow=${a.shadow}>
    <div slot="media" style="background: var(--surface2, #ddd)"></div>
    <p style="margin:0">The title's link covers the card; <a href="#other">this link</a> still works.</p>
  </pf-card>`,
};
export const HeaderActions: Story = {
  render: () => html`<pf-card style="max-width: 20rem" card-title="Settings" variant="outline">
    <svg slot="card-header" viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" /></svg>
    <button slot="card-header-actions" type="button">Edit</button>
    <p style="margin:0">An outline card with an icon and an action in its header.</p>
    <button slot="card-footer" type="button">Save</button>
  </pf-card>`,
};
export const ScrollingContent: Story = {
  render: () => html`<pf-card style="max-width: 20rem; max-height: 14rem" card-title="Release notes" overflow-content>
    ${Array.from({ length: 8 }, (_, i) => html`<p style="margin:0">Version 2.${8 - i} added something.</p>`)}
    <span slot="card-footer">Scroll for more</span>
  </pf-card>`,
};
export const Shadows: Story = {
  render: () => html`<div style="display:flex;gap:1rem">${(['none', 'sm', 'lg'] as const).map((s) => html`<pf-card style="width: 12rem" card-title=${`shadow=${s}`} shadow=${s}>A card.</pf-card>`)}</div>`,
};

/** The CSS-only card (`pf-card.css`), for cards that are markup only. */
export const CssOnly: Story = {
  render: () => html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(3,minmax(0,16rem))">
  ${['', 'pf-card--outline', 'pf-card--flat'].map((v) => html`<article class="pf-card ${v}">
    <div class="pf-card__media" style="aspect-ratio:16/9;background:var(--surface2)"></div>
    <div class="pf-card__body"><h3 class="pf-card__title"><a class="pf-card__link" href="#card">${v || 'Default'}</a></h3><p>A short description of the project.</p></div>
    <div class="pf-card__footer"><span class="pf-badge pf-badge--low">Case study</span></div>
  </article>`)}
</div>`,
};
export const HeaderAndScroll: Story = {
  render: () => html`<article class="pf-card pf-card--scroll pf-card--shadow-lg" style="height:18rem;max-width:22rem">
    <div class="pf-card__header">
      <div class="pf-card__heading"><div><h3 class="pf-card__title">Clients</h3><p class="pf-card__subtitle">Last 24 hours</p></div></div>
      <div class="pf-card__actions"><button type="button" class="pf-button pf-button--ghost">Export</button></div>
    </div>
    <div class="pf-card__body">${Array.from({ length: 14 }, (_, i) => html`<p style="margin:0">Client ${i + 1}</p>`)}</div>
    <div class="pf-card__footer">14 clients</div>
  </article>`,
};
