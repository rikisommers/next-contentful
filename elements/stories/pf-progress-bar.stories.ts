import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-progress-bar';

interface ProgressArgs {
  value: number; indeterminate: boolean; type: 'info' | 'success' | 'warning' | 'error';
  status: '' | 'good' | 'warning' | 'bad' | 'unreachable'; size: 'sm' | 'lg'; steps: number; currentStep: number; label: string;
}

const meta: Meta<ProgressArgs> = {
  title: 'Data Visualization/Progress bar',
  component: 'pf-progress-bar',
  args: { value: 40, indeterminate: false, type: 'info', status: '', size: 'sm', steps: 0, currentStep: 0, label: '' },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    type: { control: 'inline-radio', options: ['info', 'success', 'warning', 'error'] },
    status: { control: 'select', options: ['', 'good', 'warning', 'bad', 'unreachable'] },
    size: { control: 'inline-radio', options: ['sm', 'lg'] },
  },
  render: (a) => html`<pf-progress-bar style="max-width: 24rem" value=${a.value} ?indeterminate=${a.indeterminate} type=${a.type}
    status=${a.status || nothing} size=${a.size} steps=${a.steps || nothing} current-step=${a.currentStep} label=${a.label || nothing}
    >${a.label ? nothing : html`<span slot="label-before">Uploading</span>`}${a.steps || a.indeterminate ? nothing : html`<span slot="label-after">${a.value}%</span>`}</pf-progress-bar>`,
};
export default meta;
type Story = StoryObj<ProgressArgs>;

export const Default: Story = {};
export const Large: Story = { args: { size: 'lg', value: 70 } };
export const Types: Story = {
  render: () => html`<div style="display: grid; gap: 0.75rem; max-width: 24rem">
    ${(['info', 'success', 'warning', 'error'] as const).map((t) => html`<pf-progress-bar type=${t} value="60" label=${t}><span slot="label-after">${t}</span></pf-progress-bar>`)}
  </div>`,
};
export const Statuses: Story = {
  render: () => html`<div style="display: grid; gap: 0.75rem; max-width: 24rem">
    ${(['good', 'warning', 'bad', 'unreachable'] as const).map((s) => html`<pf-progress-bar status=${s} value="60" label=${s}><span slot="label-after">${s}</span></pf-progress-bar>`)}
  </div>`,
};
export const Indeterminate: Story = { args: { indeterminate: true } };
export const Steps: Story = { args: { steps: 4, currentStep: 3, label: 'Firmware update' } };
export const StepsWithStatus: Story = { args: { steps: 3, currentStep: 2, status: 'bad', label: 'Firmware update' } };
/** A capacity: `used` of `total` as the percentage, shown after the bar; `thresholds` turn it warning at 80% and error at 95%. */
export const Capacity: Story = {
  render: () => html`<div style="display:grid;gap:.75rem;max-width:24rem">${[[30, 120], [100, 120], [118, 120]].map(([used, total]) =>
    html`<pf-progress-bar label="Disk" used=${used} total=${total} show-value .thresholds=${{ warning: 80, error: 95 }}></pf-progress-bar>`)}
    <pf-progress-bar label="Seats" used="12" total="40" value-label="12 / 40"></pf-progress-bar></div>`,
};
