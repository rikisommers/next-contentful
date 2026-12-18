import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-trend';

interface TrendArgs { label: string; value: string; unit: string; data: string; deltaDirection: 'up-is-bad' | 'up-is-good'; mode: 'line' | 'area'; status: '' | 'good' | 'warning' | 'bad' | 'unreachable'; height: '' | 'xs' | 'sm' | 'md' | 'lg' }

const meta: Meta<TrendArgs> = {
  title: 'Data Visualization/Trend',
  component: 'pf-trend',
  args: { label: 'p95 latency', value: '182', unit: 'ms', data: '120, 150, 140, 165, 150, 182', deltaDirection: 'up-is-bad', mode: 'line', status: '', height: 'sm' },
  argTypes: {
    deltaDirection: { control: 'inline-radio', options: ['up-is-bad', 'up-is-good'] },
    mode: { control: 'inline-radio', options: ['line', 'area'] },
    status: { control: 'inline-radio', options: ['', 'good', 'warning', 'bad', 'unreachable'] },
    height: { control: 'inline-radio', options: ['', 'xs', 'sm', 'md', 'lg'] },
  },
  render: (a) => html`<div style="width:16rem"><pf-trend label=${a.label} value=${a.value} unit=${a.unit || nothing} data=${a.data}
    delta-direction=${a.deltaDirection} mode=${a.mode} status=${a.status || nothing} height=${a.height || nothing}></pf-trend></div>`,
};
export default meta;
type Story = StoryObj<TrendArgs>;

export const Default: Story = {};
export const UpIsGood: Story = { args: { label: 'Uptime', value: '99.2', unit: '%', data: '99.8, 99.7, 99.6, 99.4, 99.2', deltaDirection: 'up-is-good', mode: 'area', status: 'good' } };
export const Improving: Story = { args: { label: 'Error rate', value: '0.4', unit: '%', data: '1.2, 0.9, 0.8, 0.6, 0.4' } };
export const Dashboard: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(3,14rem);gap:1.5rem">
    <pf-trend label="Requests" value="1.4k" data="900, 1100, 1000, 1300, 1400" delta-direction="up-is-good" height="sm"></pf-trend>
    <pf-trend label="p95 latency" value="182" unit="ms" data="120, 150, 140, 182" height="sm"></pf-trend>
    <pf-trend label="Uptime" value="99.2" unit="%" delta="-0.6" delta-direction="up-is-good" data="99.8, 99.6, 99.4, 99.2" mode="area" status="warning" height="sm"></pf-trend>
  </div>`,
};
