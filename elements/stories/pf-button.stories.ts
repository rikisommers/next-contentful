import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-button';

interface ButtonArgs {
  label: string;
  mode: 'button' | 'link';
  variant: 'default' | 'primary' | 'secondary' | 'transparent';
  size: 'sm' | 'md' | 'lg';
  effect: '' | 'wipe';
  disabled: boolean;
  href: string;
}

const icon = html`<svg slot="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 2v9m-4-4 4 4 4-4M3 14h10"/></svg>`;

const meta: Meta<ButtonArgs> = {
  title: 'Actions/Button',
  component: 'pf-button',
  args: { label: 'Download', mode: 'button', variant: 'default', size: 'md', effect: '', disabled: false, href: '#' },
  argTypes: {
    mode: { control: 'inline-radio', options: ['button', 'link'] },
    variant: { control: 'inline-radio', options: ['default', 'primary', 'secondary', 'transparent'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    effect: { control: 'inline-radio', options: ['', 'wipe'] },
  },
  parameters: { actions: { handles: ['click', 'pf-navigate'] } },
  render: (a) => html`<pf-button mode=${a.mode} variant=${a.variant} size=${a.size} effect=${a.effect || nothing}
    ?disabled=${a.disabled} href=${a.mode === 'link' ? a.href : nothing}>${a.label}</pf-button>`,
};
export default meta;
type Story = StoryObj<ButtonArgs>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Transparent: Story = { args: { variant: 'transparent' } };
export const Wipe: Story = { args: { variant: 'primary', effect: 'wipe' } };
export const Link: Story = { args: { mode: 'link', label: 'Get in touch', variant: 'primary' } };
export const Disabled: Story = { args: { disabled: true } };
export const Sizes: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
    <pf-button size="sm">Small</pf-button><pf-button size="md">Medium</pf-button><pf-button size="lg">Large</pf-button></div>`,
};
export const WithIcons: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
    <pf-button variant="secondary">${icon}Download</pf-button>
    <pf-button label="Download">${icon}</pf-button></div>`,
};
