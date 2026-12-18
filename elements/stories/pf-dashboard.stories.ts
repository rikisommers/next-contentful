import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-dashboard';
import '../components/pf-chart';
import '../components/pf-progress-bar';

interface BoardArgs { readonly: boolean; noAnimation: boolean; fixedColumns: boolean; rowHeight: number; gap: number }

const widgets = html`
  <section slot="traffic" data-x="0" data-y="0" data-w="16" data-h="3" style="padding:.75rem"><h3 style="margin:0 0 .5rem">Traffic</h3>
    <pf-chart type="area" style="height:140px"><table><thead><tr><th>Hour</th><th>Mbps</th></tr></thead><tbody>
      ${[12, 18, 15, 22, 30, 26, 34, 28].map((v, i) => html`<tr><td>${i}:00</td><td>${v}</td></tr>`)}</tbody></table></pf-chart></section>
  <section slot="clients" data-x="16" data-y="0" data-w="8" data-h="3" style="padding:.75rem"><h3 style="margin:0">Clients</h3><p style="font-size:2.5rem;font-weight:700;margin:.5rem 0">248</p></section>
  <section slot="health" data-x="0" data-y="3" data-w="24" data-h="2" style="padding:.75rem"><h3 style="margin:0 0 .75rem">Device health</h3>
    <pf-progress-bar value="70" label="Online"><span slot="label-before">70% online</span></pf-progress-bar></section>`;

const meta: Meta<BoardArgs> = {
  title: 'Layout/Dashboard',
  component: 'pf-dashboard',
  args: { readonly: false, noAnimation: false, fixedColumns: false, rowHeight: 80, gap: 8 },
  argTypes: { rowHeight: { control: { type: 'range', min: 40, max: 120 } }, gap: { control: { type: 'range', min: 0, max: 24 } } },
  parameters: { actions: { handles: ['pf-layout-change', 'pf-item-change', 'pf-edit', 'pf-remove'] } },
  render: (a) => html`<pf-dashboard label="Network" ?readonly=${a.readonly} ?no-animation=${a.noAnimation} ?fixed-columns=${a.fixedColumns}
    row-height=${a.rowHeight} gap=${a.gap}>${widgets}</pf-dashboard>`,
};
export default meta;
type Story = StoryObj<BoardArgs>;

export const Default: Story = {};
export const ReadOnly: Story = { args: { readonly: true } };
export const DragHandle: Story = {
  render: () => html`<pf-dashboard label="Network" drag-handle="h3">${widgets}</pf-dashboard>`,
};
export const FromScript: Story = {
  render: () => html`<pf-dashboard label="Metrics" fixed-columns .items=${[
    { id: 'a', x: 0, y: 0, w: 8, h: 2 }, { id: 'b', x: 8, y: 0, w: 8, h: 2 }, { id: 'c', x: 16, y: 0, w: 8, h: 2 },
  ]}>${['a', 'b', 'c'].map((id, i) => html`<div slot=${id} style="padding:.75rem"><h3 style="margin:0">Metric ${i + 1}</h3><p>${[42, 17, 98][i]}</p></div>`)}</pf-dashboard>`,
};
