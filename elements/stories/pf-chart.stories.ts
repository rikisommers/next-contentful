import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-chart';
import { CHART_PALETTES, type ChartPalette } from '../components/chart-palette';

interface ChartArgs { type: 'line' | 'area' | 'bar' | 'pie' | 'donut'; label: string; stacked: boolean; horizontal: boolean; legend: 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'none'; palette: ChartPalette; hideGrid: boolean; unit: string; height: '' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' }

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
  title: 'Data Visualization/Chart',
  component: 'pf-chart',
  args: { type: 'bar', label: 'Visits by source', stacked: false, horizontal: false, legend: 'auto', palette: 'categorical', hideGrid: false, unit: '', height: '' },
  argTypes: {
    type: { control: 'inline-radio', options: ['line', 'area', 'bar', 'pie', 'donut'] },
    legend: { control: 'inline-radio', options: ['auto', 'top', 'bottom', 'left', 'right', 'none'] },
    palette: { control: 'inline-radio', options: [...CHART_PALETTES] },
    height: { control: 'inline-radio', options: ['', 'xs', 'sm', 'md', 'lg', 'xl'] },
  },
  parameters: { actions: { handles: ['pf-select-point', 'pf-toggle-series'] } },
  render: (a) => html`<div style="max-width:40rem"><pf-chart type=${a.type} label=${a.label} ?stacked=${a.stacked} ?horizontal=${a.horizontal}
    legend=${a.legend} palette=${a.palette} ?hide-grid=${a.hideGrid} unit=${a.unit || nothing} height=${a.height || nothing}>${table()}</pf-chart></div>`,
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
const latency = { labels: ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07'], series: [{ name: 'p95', values: [120, 180, 150, 240, 170, 130, 160] }] };
export const Thresholds: Story = {
  render: () => html`<div style="max-width:40rem"><pf-chart type="line" label="Latency" unit="ms" label-format="date" .data=${latency}
    .thresholds=${[{ label: 'Budget', value: 200, color: '#dc2626' }, { label: 'Target', value: [100, 100, 110, 120, 120, 110, 100], stepped: true, color: '#16a34a' }]}></pf-chart></div>`,
};
export const TimeRange: Story = {
  render: () => html`<div style="max-width:40rem"><pf-chart type="area" label="Latency, 3–6 March" unit="ms" label-format="date" x-min="2026-03-03" x-max="2026-03-06" .data=${latency}></pf-chart></div>`,
};
export const DonutCentre: Story = {
  render: () => html`<div style="max-width:28rem"><pf-chart type="donut" label="Devices" height="md" legend="right" center-value="248" center-text="devices" cutout="75" segment-gap="0" palette="status">
    <table><thead><tr><th>State</th><th>Devices</th></tr></thead><tbody>
      <tr><th>Good</th><td>200</td></tr><tr><th>Warning</th><td>30</td></tr><tr><th>Bad</th><td>12</td></tr><tr><th>Unreachable</th><td>6</td></tr></tbody></table>
  </pf-chart></div>`,
};
export const StatusSparklines: Story = {
  render: () => html`<div style="display:grid;gap:.75rem;width:10rem">
    ${(['good', 'warning', 'bad', 'unreachable'] as const).map((status) => html`<pf-chart type="area" sparkline height="xs" status=${status} label=${`Signal, ${status}`}
      .data=${{ labels: ['1', '2', '3', '4', '5', '6', '7'], series: [{ name: 'Signal', values: [5, 8, 6, 9, 12, 7, 10] }] }}></pf-chart>`)}
  </div>`,
};

/** Twelve series: the ten categorical hues, then the first two again in a deeper tone. */
export const CategoricalPalette: Story = {
  render: () => html`<div style="max-width:40rem"><pf-chart type="bar" stacked label="Twelve series" .data=${{
    labels: ['Q1', 'Q2', 'Q3'],
    series: Array.from({ length: 12 }, (_, i) => ({ name: `Series ${i + 1}`, values: [3 + (i % 4), 4 + (i % 3), 2 + (i % 5)] })),
  }}></pf-chart></div>`,
};
export const SequentialPalette: Story = {
  render: () => html`<div style="max-width:24rem"><pf-chart type="donut" palette="sequential" label="Response time" unit="ms" .data=${{
    labels: ['< 100', '100–250', '250–500', '500–1000', '> 1000'],
    series: [{ name: 'Requests', values: [520, 310, 140, 45, 12] }],
  }}></pf-chart></div>`,
};
export const EventsPalette: Story = {
  render: () => html`<div style="max-width:40rem"><pf-chart type="bar" stacked palette="events" label="Events by day" .data=${{
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    series: [{ name: 'Critical', values: [2, 0, 1, 4, 1] }, { name: 'Warning', values: [6, 4, 8, 5, 3] }, { name: 'Healthy', values: [40, 44, 39, 42, 45] }],
  }}></pf-chart></div>`,
};
export const AlertPalette: Story = {
  render: () => html`<div style="max-width:24rem"><pf-chart type="donut" palette="alert" label="Alerts" .data=${{
    labels: ['Healthy', 'Warning', 'Critical', 'Unknown'],
    series: [{ name: 'Checks', values: [128, 14, 5, 3] }],
  }}></pf-chart></div>`,
};
export const StatusPalette: Story = {
  render: () => html`<div style="max-width:24rem"><pf-chart type="pie" palette="status" label="Services by status" .data=${{
    labels: ['Online', 'Warning', 'Offline', 'Unknown', 'Provisioning'],
    series: [{ name: 'Services', values: [42, 6, 3, 2, 4] }],
  }}></pf-chart></div>`,
};
