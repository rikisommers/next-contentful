import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-icon';
import { BASE_ICONS, registerIcons } from '../components/icons';

registerIcons(BASE_ICONS);

interface IconArgs { name: string; size: string; label: string }

const meta: Meta<IconArgs> = {
  title: 'Decoration/Icon',
  component: 'pf-icon',
  args: { name: 'search', size: '24', label: '' },
  argTypes: {
    name: { control: 'select', options: Object.keys(BASE_ICONS) },
    size: { control: 'text' },
  },
  render: (a) => html`<pf-icon name=${a.name} size=${a.size} label=${a.label || nothing}></pf-icon>`,
};
export default meta;
type Story = StoryObj<IconArgs>;

export const Default: Story = {};
export const BaseSet: Story = {
  render: () => html`<ul style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(7rem,1fr));list-style:none;padding:0">
    ${Object.keys(BASE_ICONS).map((name) => html`<li style="align-items:center;display:flex;flex-direction:column;gap:.5rem;font-size:.75rem"><pf-icon name=${name} size="24"></pf-icon>${name}</li>`)}
  </ul>`,
};
export const Sizes: Story = {
  render: () => html`<div style="align-items:end;display:flex;gap:1rem">${['16', '1.5rem', 'xs', 'sm', 'md', 'lg'].map((size) => html`<pf-icon name="settings" size=${size}></pf-icon>`)}</div>`,
};
