import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-loading';

interface LoadingArgs { variant: 'spinner' | 'dots' | 'typing' | 'wave'; type: 'default' | 'error' | 'secondary' | 'current'; size: 'sm' | 'md' | 'lg'; label: string; text: string }

const meta: Meta<LoadingArgs> = {
  title: 'Feedback/Loading',
  component: 'pf-loading',
  args: { variant: 'spinner', type: 'default', size: 'md', label: '', text: '' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['spinner', 'dots', 'typing', 'wave'] },
    type: { control: 'inline-radio', options: ['default', 'error', 'secondary', 'current'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  render: (a) => html`<pf-loading variant=${a.variant} type=${a.type} size=${a.size} label=${a.label || nothing}>${a.text}</pf-loading>`,
};
export default meta;
type Story = StoryObj<LoadingArgs>;

export const Default: Story = {};
export const WithText: Story = { args: { text: 'Loading results' } };
export const Variants: Story = {
  render: () => html`<div style="display: flex; gap: 2rem; align-items: center">
    ${(['spinner', 'dots', 'typing', 'wave'] as const).map((v) => html`<pf-loading variant=${v}></pf-loading>`)}
  </div>`,
};
export const Sizes: Story = {
  render: () => html`<div style="display: flex; gap: 2rem; align-items: center">
    ${(['sm', 'md', 'lg'] as const).map((s) => html`<pf-loading size=${s}></pf-loading>`)}
  </div>`,
};
export const Types: Story = {
  render: () => html`<div style="display: flex; gap: 2rem; align-items: center; color: #7c3aed">
    ${(['default', 'error', 'secondary', 'current'] as const).map((t) => html`<pf-loading type=${t} variant="dots">${t}</pf-loading>`)}
  </div>`,
};
