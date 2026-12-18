import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-list-item.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/List item' };
export default meta;
type Story = StoryObj;

const icon = html`<svg class="pf-list-item__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="4" width="12" height="8" rx="1.5"/><path d="M5 8h.01M8 8h.01"/></svg>`;

export const Default: Story = {
  render: () => html`<ul class="pf-list" style="max-width:28rem">
    <li class="pf-list-item"><span class="pf-list-item__details">${icon}<span class="pf-list-item__text"><span class="pf-list-item__title">Gateway</span><span class="pf-list-item__subtitle">Server room</span></span></span><span class="pf-list-item__content">Online</span></li>
    <li class="pf-list-item"><span class="pf-list-item__details">${icon}<span class="pf-list-item__prefix">AP</span><span class="pf-list-item__text"><span class="pf-list-item__title" title="Office access point on the second floor, east wing">Office access point on the second floor, east wing</span></span></span><span class="pf-list-item__content">42 clients</span></li>
    <li class="pf-list-item"><span class="pf-list-item__details"><span class="pf-list-item__text"><span class="pf-list-item__title">Firmware</span></span></span><span class="pf-list-item__content"><span class="pf-badge pf-badge--low">2.4.1</span></span></li>
  </ul>`,
};
export const Selectable: Story = {
  render: () => html`<ul class="pf-list" style="max-width:28rem">
    ${['Gateway', 'Switch 2', 'Access point 4'].map((name, i) => html`<li><button type="button" class="pf-list-item pf-list-item--selectable pf-list-item--md" aria-current=${i === 1 ? 'true' : 'false'}>
      <span class="pf-list-item__details"><span class="pf-list-item__text"><span class="pf-list-item__title">${name}</span><span class="pf-list-item__subtitle">Site A</span></span></span>
      <span class="pf-list-item__content">${[12, 4, 42][i]} clients</span></button></li>`)}
  </ul>`,
};
