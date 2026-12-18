import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-loading';

/** CSS only: classes on native elements (`elements/components/pf-empty-state.css`, loaded by the preview). */
const meta: Meta = { title: 'Feedback/Empty state' };
export default meta;
type Story = StoryObj;

export const Pictures: Story = {
  render: () => html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(2,minmax(0,22rem))">
    <div class="pf-empty-state pf-empty-state--sm pf-empty-state--no-data"><p class="pf-empty-state__title">No data yet</p><p class="pf-empty-state__text">Devices report every five minutes.</p></div>
    <div class="pf-empty-state pf-empty-state--sm pf-empty-state--no-results"><p class="pf-empty-state__title">No matches</p><p class="pf-empty-state__text">Try fewer filters.</p><a href="#clear">Clear filters</a></div>
    <div class="pf-empty-state pf-empty-state--sm pf-empty-state--no-access"><p class="pf-empty-state__title">No access</p><p class="pf-empty-state__text">Ask an admin to add you to this site.</p></div>
    <div class="pf-empty-state pf-empty-state--sm pf-empty-state--chart-no-data" style="min-height:12rem"><p class="pf-empty-state__title">Nothing to chart</p><p class="pf-empty-state__text">Pick a longer time range.</p></div>
  </div>`,
};
export const Loading: Story = {
  render: () => html`<div class="pf-empty-state pf-empty-state--sm" aria-busy="true">
    <div class="pf-empty-state__status"><pf-loading size="sm" label="Loading devices"></pf-loading><p class="pf-empty-state__title">Loading devices</p></div>
  </div>`,
};
export const Inline: Story = {
  render: () => html`<div class="pf-empty-state pf-empty-state--xs pf-empty-state--no-results"><p class="pf-empty-state__text">No alerts in the last 24 hours.</p></div>`,
};
