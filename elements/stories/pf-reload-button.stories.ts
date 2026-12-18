import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-reload-button';

const wait = (ms: number, fail = false) => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Failed')) : resolve()), ms));

const meta: Meta = {
  title: 'Actions/Reload button',
  component: 'pf-reload-button',
  parameters: { actions: { handles: ['pf-reload', 'pf-reloaded'] } },
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<pf-reload-button @pf-reload=${(e: CustomEvent<{ waitUntil(p: Promise<unknown>): void }>) => e.detail.waitUntil(wait(1200))}>Refresh</pf-reload-button>`,
};
export const IconOnly: Story = {
  render: () => html`<pf-reload-button label="Refresh feed" @pf-reload=${(e: CustomEvent<{ waitUntil(p: Promise<unknown>): void }>) => e.detail.waitUntil(wait(1200))}></pf-reload-button>`,
};
export const Failing: Story = {
  render: () => html`<pf-reload-button @pf-reload=${(e: CustomEvent<{ waitUntil(p: Promise<unknown>): void }>) => e.detail.waitUntil(wait(800, true))}>Refresh</pf-reload-button>`,
};
export const Disabled: Story = { render: () => html`<pf-reload-button disabled>Refresh</pf-reload-button>` };
export const UpdatesAvailable: Story = {
  render: () => html`<div style="display:flex;gap:1rem;padding-top:2.5rem">
    <pf-reload-button label="Reload" has-updates></pf-reload-button>
    <pf-reload-button label="Reload" has-updates updates-severity="warning"></pf-reload-button>
    <pf-reload-button label="Reload" has-updates updates-severity="error"></pf-reload-button>
    <pf-reload-button has-updates>Refresh</pf-reload-button>
  </div>`,
};
