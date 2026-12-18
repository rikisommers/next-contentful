import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-time-range-picker';

interface TimeArgs { label: string; hideLabel: boolean; value: string; min: string; max: string; noCustom: boolean; disabled: boolean; rangeLimit: number; minSeconds: number; showAllTime: boolean; dateOnly: boolean; variant: 'menu' | 'buttons' }

const meta: Meta<TimeArgs> = {
  title: 'Form Controls/Time range picker',
  component: 'pf-time-range-picker',
  args: { label: 'Traffic for', hideLabel: false, value: '', min: '', max: '', noCustom: false, disabled: false, rangeLimit: 7, minSeconds: 0, showAllTime: false, dateOnly: false, variant: 'menu' },
  argTypes: { variant: { control: 'inline-radio', options: ['menu', 'buttons'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<div style="min-height:24rem"><pf-time-range-picker label=${a.label} ?hide-label=${a.hideLabel} value=${a.value || nothing}
    min=${a.min || nothing} max=${a.max || nothing} ?no-custom=${a.noCustom} ?disabled=${a.disabled} name="period"
    range-limit=${a.rangeLimit} min-seconds=${a.minSeconds || nothing} ?show-all-time=${a.showAllTime} ?date-only=${a.dateOnly} variant=${a.variant}>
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
export const RangeLimitAndAllTime: Story = { args: { rangeLimit: 7, showAllTime: true } };
export const NoRangeLimit: Story = { args: { rangeLimit: 0, showAllTime: true } };
export const EndsNow: Story = { args: { value: '2026-12-01T08:00/now' } };
export const WholeDays: Story = { args: { dateOnly: true, value: '2026-12-01/2026-12-03' } };
export const Buttons: Story = { args: { variant: 'buttons' } };
