import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ToasterService } from '../components/toaster';
import '../components/pf-toaster';

const meta: Meta = {
  title: 'Overlays/Toaster',
  component: 'pf-toaster',
  parameters: { actions: { handles: ['pf-dismiss'] } },
};
export default meta;
type Story = StoryObj;

export const Types: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap">
    <button type="button" @click=${() => ToasterService.show('default', 'Theme saved')}>Default</button>
    <button type="button" @click=${() => ToasterService.success('Theme saved', { title: 'Saved' })}>Success</button>
    <button type="button" @click=${() => ToasterService.info('A new version is out')}>Info</button>
    <button type="button" @click=${() => ToasterService.warning('Theme deleted', { timeout: 8000, showProgress: true, pauseOnHover: true, action: { label: 'Undo', onTrigger: () => ToasterService.success('Restored') } })}>Warning with Undo</button>
    <button type="button" @click=${() => ToasterService.error("Couldn't save", { timeout: 0, closeButton: true })}>Error (stays)</button>
    <button type="button" @click=${() => ToasterService.clear()}>Clear</button>
  </div>`,
};
export const Positions: Story = {
  render: () => html`<div style="display:flex;gap:.5rem;flex-wrap:wrap">
    ${(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const).map(
      (position) => html`<button type="button" @click=${() => ToasterService.info(position, { position })}>${position}</button>`,
    )}
  </div>`,
};
