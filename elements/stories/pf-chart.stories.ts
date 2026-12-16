import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-chart';

interface ChartArgs { type: 'line' | 'area' | 'bar' | 'pie' | 'donut'; label: string; stacked: boolean; horizontal: boolean; legend: 'auto' | 'top' | 'bottom' | 'none'; hideGrid: boolean; unit: string }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const SERIES: [string, number[]][] = [
  ['Organic', [420, 480, 530, 590, 620, 700]],
  ['Referral', [120, 150, 140, 190, 210, 260]],
  ['Social', [80, 60, 95, 110, 120, 90]],
];

const table = (series = SERIES) => html`<table>
  <caption>Visits by source</caption>
  <thead><tr><th>Month</th>${series.map(([name]) => html`<th>${name}</th>`)}</tr></thead>
  <tbody>${MONTHS.map((m, i) => html`<tr><th>${m}</th>${series.map(([, v]) => html`<td>${v[i]}</td>`)}</tr>`)}</tbody>
</table>`;

const meta: Meta<ChartArgs> = {
  title: 'Data/Chart',
  component: 'pf-chart',
  args: { type: 'bar', label: 'Visits by source', stacked: false, horizontal: false, legend: 'auto', hideGrid: false, unit: '' },
  argTypes: {
    type: { control: 'inline-radio', options: ['line', 'area', 'bar', 'pie', 'donut'] },
    legend: { control: 'inline-radio', options: ['auto', 'top', 'bottom', 'none'] },
  },
  parameters: { actions: { handles: ['pf-select-point', 'pf-toggle-series'] } },
  render: (a) => html`<div style="max-width:40rem"><pf-chart type=${a.type} label=${a.label} ?stacked=${a.stacked} ?horizontal=${a.horizontal}
    legend=${a.legend} ?hide-grid=${a.hideGrid} unit=${a.unit || nothing}>${table()}</pf-chart></div>`,
};
export default meta;
type Story = StoryObj<ChartArgs>;

export const Bar: Story = {};
export const StackedBar: Story = { args: { stacked: true } };
export const HorizontalBar: Story = { args: { horizontal: true } };
export const Line: Story = { args: { type: 'line' } };
export const Area: Story = { args: { type: 'area', stacked: true } };
export const Pie: Story = {
  render: () => html`<div style="max-width:24rem"><pf-chart type="pie" label="Budget">${table([['Budget', [40, 25, 15, 10, 6, 4]]])}</pf-chart></div>`,
};
export const Donut: Story = {
  render: () => html`<div style="max-width:24rem"><pf-chart type="donut" label="Budget" currency="USD">${table([['Budget', [40000, 25000, 15000, 10000, 6000, 4000]]])}</pf-chart></div>`,
};
export const Sparkline: Story = {
  render: () => html`<div style="width:8rem"><pf-chart type="line" sparkline label="Visits this week" .data=${{ labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], series: [{ name: 'Visits', values: [5, 8, 6, 9, 12, 7, 10] }] }}></pf-chart></div>`,
};
