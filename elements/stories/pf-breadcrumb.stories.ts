import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-breadcrumb';

interface BreadcrumbArgs { label: string }

const meta: Meta<BreadcrumbArgs> = {
  title: 'Navigation/Breadcrumb',
  component: 'pf-breadcrumb',
  args: { label: 'Breadcrumb' },
  parameters: { actions: { handles: ['pf-select'] } },
  render: (a) => html`<pf-breadcrumb label=${a.label}>
    <pf-breadcrumb-item href="#home">Home</pf-breadcrumb-item>
    <pf-breadcrumb-item href="#work">Work</pf-breadcrumb-item>
    <pf-breadcrumb-item current>This project</pf-breadcrumb-item>
  </pf-breadcrumb>`,
};
export default meta;
type Story = StoryObj<BreadcrumbArgs>;

export const Default: Story = {};
export const FromValues: Story = {
  render: () => html`<pf-breadcrumb .values=${['Network', 'Site A', 'Core switch']}></pf-breadcrumb>`,
};
export const WithPrefix: Story = {
  render: () => html`<pf-breadcrumb .values=${['Network', 'Site A', 'Core switch']} .getPrefix=${(i: number) => `L${i + 1}`} prefix-delimiter=": "></pf-breadcrumb>`,
};
export const ScriptedItems: Story = {
  render: () => html`<pf-breadcrumb @pf-select=${(e: Event) => e.preventDefault()}>
    <pf-breadcrumb-item>Projects</pf-breadcrumb-item>
    <pf-breadcrumb-item>Design system</pf-breadcrumb-item>
    <pf-breadcrumb-item current>Tokens</pf-breadcrumb-item>
  </pf-breadcrumb>`,
};
export const Wrapping: Story = {
  render: () => html`<div style="max-width: 16rem"><pf-breadcrumb .values=${['Home', 'Organisation', 'Engineering', 'Platform', 'Components', 'Breadcrumb']}></pf-breadcrumb></div>`,
};
