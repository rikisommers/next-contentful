import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-control-group.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Control group' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
  <div class="pf-control-group" role="group" aria-label="Search"><input class="pf-control-group__grow" type="search" aria-label="Search"><button type="submit">Go</button></div>
  <div class="pf-control-group" role="group" aria-label="Width"><input type="number" aria-label="Width" value="320"><span class="pf-control-group__addon">px</span></div>
  <div class="pf-control-group" role="group" aria-label="Align"><button type="button" aria-pressed="true">Left</button><button type="button" aria-pressed="false">Centre</button><button type="button" aria-pressed="false">Right</button></div>
</div>`,
};
export const Vertical: Story = {
  render: () => html`<div class="pf-control-group pf-control-group--vertical" role="group" aria-label="Zoom">
    <button type="button">Zoom in</button><button type="button">Reset</button><button type="button">Zoom out</button>
  </div>`,
};
