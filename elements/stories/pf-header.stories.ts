import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-header';

interface HeaderArgs { headerTitle: string; subtitle: string; eyebrow: string; size: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'; border: boolean; flush: boolean }

const meta: Meta<HeaderArgs> = {
  title: 'Layout/Header',
  component: 'pf-header',
  args: { headerTitle: 'Case studies', subtitle: 'Selected projects, newest first.', eyebrow: 'Work', size: 'h1', border: true, flush: false },
  argTypes: { size: { control: 'inline-radio', options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] } },
  render: (a) => html`<pf-header header-title=${a.headerTitle} subtitle=${a.subtitle || nothing} eyebrow=${a.eyebrow || nothing} size=${a.size}
    ?border=${a.border} ?flush=${a.flush}>
    <button slot="actions" type="button">Filter</button>
    <button slot="actions" type="button">New</button>
  </pf-header>`,
};
export default meta;
type Story = StoryObj<HeaderArgs>;

export const Default: Story = {};
export const Section: Story = { args: { size: 'h3', eyebrow: '', border: false, headerTitle: 'Related work', subtitle: 'More like this.' } };
export const WithSlots: Story = {
  render: () => html`<pf-header header-title="Core switch" subtitle="Online for 12 days" size="h2" border>
    <span slot="title-prefix" style="width:2.5rem;height:2.5rem;border-radius:50%;background:var(--surface2, #ddd);display:block"></span>
    <svg slot="icon" viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" /></svg>
    <span slot="title-suffix" class="pf-badge pf-badge--low">Online</span>
    <button slot="actions" type="button">Restart</button>
  </pf-header>`,
};
export const CustomTitle: Story = {
  render: () => html`<pf-header><h2 slot="custom-title" style="margin:0">A title of my own</h2><span slot="subtitle-content">And a subtitle with <a href="#x">a link</a>.</span></pf-header>`,
};
export const SizesAndSlots: Story = {
  render: () => html`<div style="display:grid;gap:1.5rem">
    ${(['h2', 'h4', 'h6'] as const).map((size) => html`<pf-header size=${size} header-title="Office network" subtitle=${`Size ${size}.`} border>
      <span slot="title-prefix">Site</span>
      <span slot="title-suffix" class="pf-badge pf-badge--success pf-badge--low">Online</span>
      <button slot="actions" type="button">Edit</button>
    </pf-header>`)}
  </div>`,
};
