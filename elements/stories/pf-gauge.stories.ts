import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-gauge';

interface GaugeArgs { value: number; min: number; max: number; thresholds: string; status: '' | 'good' | 'warning' | 'bad' | 'unreachable'; unit: string; centerText: string; cutout: number; height: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }

const meta: Meta<GaugeArgs> = {
  title: 'Data Visualization/Gauge',
  component: 'pf-gauge',
  args: { value: 72, min: 0, max: 100, thresholds: '', status: '', unit: '%', centerText: 'CPU', cutout: 70, height: 'md' },
  argTypes: {
    status: { control: 'inline-radio', options: ['', 'good', 'warning', 'bad', 'unreachable'] },
    height: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
    value: { control: { type: 'range', min: 0, max: 100 } },
    cutout: { control: { type: 'range', min: 10, max: 95 } },
  },
  render: (a) => html`<div style="max-width:24rem;padding-top:2rem"><pf-gauge value=${a.value} min=${a.min} max=${a.max} thresholds=${a.thresholds || nothing}
    status=${a.status || nothing} unit=${a.unit || nothing} center-text=${a.centerText || nothing} cutout=${a.cutout} height=${a.height}></pf-gauge></div>`,
};
export default meta;
type Story = StoryObj<GaugeArgs>;

export const Default: Story = {};
export const WithZones: Story = { args: { thresholds: '60, 85', status: 'warning' } };
export const Statuses: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(4,10rem);gap:1rem;padding-top:2rem">
    ${([['good', 34], ['warning', 72], ['bad', 93], ['unreachable', 0]] as const).map(([status, value]) =>
      html`<pf-gauge value=${value} unit="%" center-text=${status} status=${status} height="sm"></pf-gauge>`)}
  </div>`,
};
export const CustomScale: Story = { args: { value: 3.2, min: 0, max: 5, unit: 'GB', centerText: 'of 5 GB', thresholds: '4, 4.5' } };
