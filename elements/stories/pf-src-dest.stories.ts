import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-src-dest.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Source and destination' };
export default meta;
type Story = StoryObj;

const end = (title: string, text: string, subtitle: string) => html`<div class="pf-src-dest__end">
  <p class="pf-src-dest__title">${title}</p><p class="pf-src-dest__text">${text}</p><p class="pf-src-dest__subtitle">${subtitle}</p></div>`;

export const Default: Story = {
  render: () => html`<div class="pf-src-dest">${end('Source', '10.0.0.12', 'Office LAN')}<span class="pf-src-dest__arrows" role="img" aria-label="to and from"></span>${end('Destination', '172.16.4.9', 'Data centre')}</div>`,
};
export const OneWayCentred: Story = {
  render: () => html`<div class="pf-src-dest pf-src-dest--center pf-src-dest--one-way">${end('From', 'Backup server', 'Nightly')}<span class="pf-src-dest__arrows" role="img" aria-label="to"></span>${end('To', 'Cold storage', 'EU West')}</div>`,
};
