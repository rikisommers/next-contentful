import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-time-range-picker';

interface TimeArgs { label: string; hideLabel: boolean; value: string; min: string; max: string; noCustom: boolean; disabled: boolean }

const meta: Meta<TimeArgs> = {
  title: 'Form Controls/Time range picker',
  component: 'pf-time-range-picker',
  args: { label: 'Traffic for', hideLabel: false, value: '', min: '', max: '', noCustom: false, disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<div style="min-height:24rem"><pf-time-range-picker label=${a.label} ?hide-label=${a.hideLabel} value=${a.value || nothing}
    min=${a.min || nothing} max=${a.max || nothing} ?no-custom=${a.noCustom} ?disabled=${a.disabled} name="period">
    <option value="1h">Last hour</option>
    <option value="24h" selected>Last 24 hours</option>
    <option value="7d">Last 7 days</option>
    <option value="30d">Last 30 days</option>
    <option value="today">Today</option>
  </pf-time-range-picker></div>`,
};
export default meta;
type Story = StoryObj<TimeArgs>;

export const Default: Story = {};
export const CustomRange: Story = { args: { value: '2026-12-01T09:00/2026-12-02T17:30' } };
export const PresetsOnly: Story = { args: { noCustom: true } };
export const Limited: Story = { args: { min: '2026-01-01T00:00', max: '2026-12-31T23:59' } };
export const DefaultPresets: Story = { render: () => html`<div style="min-height:24rem"><pf-time-range-picker label="Period"></pf-time-range-picker></div>` };
export const Disabled: Story = { args: { disabled: true } };
