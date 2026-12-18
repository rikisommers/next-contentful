import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-layout';
import '../components/pf-tabs';

type Template = 'master-detail' | 'tabset' | 'content-container';
const box = 'padding:1rem;background:color-mix(in srgb, currentColor 5%, transparent)';

const meta: Meta<{ template: Template; clip: boolean }> = {
  title: 'Layout/Layout',
  component: 'pf-layout',
  args: { template: 'master-detail', clip: false },
  argTypes: { template: { control: 'inline-radio', options: ['master-detail', 'tabset', 'content-container'] } },
  render: (a) => html`<div style="height: 20rem; border: 1px solid color-mix(in srgb, currentColor 15%, transparent)">
    <pf-layout template=${a.template} ?clip=${a.clip}>
      <nav slot="master" style=${box}>Master: a list</nav>
      <section slot="detail" style=${box}>${Array.from({ length: 20 }, (_, i) => html`<p>Detail line ${i + 1}</p>`)}</section>
      <div slot="tabset-navigation" style=${box}>Tabs</div>
      <div slot="tabset-content" style=${box}>Tab content</div>
      <div style=${box}>A centred column of content.</div>
    </pf-layout>
  </div>`,
};
export default meta;
type Story = StoryObj<{ template: Template; clip: boolean }>;

export const MasterDetail: Story = {};
export const Tabset: Story = {
  render: () => html`<pf-layout template="tabset" style="height: 16rem">
    <pf-tabs slot="tabset-navigation" label="Sections"><pf-tab-panel label="Overview" active></pf-tab-panel><pf-tab-panel label="Settings"></pf-tab-panel></pf-tabs>
    <div slot="tabset-content" style=${box}>${Array.from({ length: 12 }, (_, i) => html`<p>Content line ${i + 1}</p>`)}</div>
  </pf-layout>`,
};
export const ContentContainer: Story = {
  render: () => html`<pf-layout template="content-container"><div style=${box}>A column at most 48rem wide, centred, with room above and below.</div></pf-layout>`,
};
