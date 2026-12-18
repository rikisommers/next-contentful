import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-status-bar';

interface BarArgs { size: 'sm' | 'md' | 'lg'; tooltipMode: 'segment' | 'summary'; showValues: boolean; segmentGap: number; noTooltip: boolean }

const meta: Meta<BarArgs> = {
  title: 'Data Visualization/Status bar',
  component: 'pf-status-bar',
  args: { size: 'md', tooltipMode: 'segment', showValues: false, segmentGap: 0, noTooltip: false },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    tooltipMode: { control: 'inline-radio', options: ['segment', 'summary'] },
    segmentGap: { control: { type: 'range', min: 0, max: 6 } },
  },
  render: (a) => html`<div style="max-width:30rem;padding-top:5rem"><pf-status-bar label="Devices" size=${a.size} tooltip-mode=${a.tooltipMode}
    ?show-values=${a.showValues} segment-gap=${a.segmentGap} ?no-tooltip=${a.noTooltip}>
    <data value="62" data-color="#16a34a" data-value="124 devices">Online</data>
    <data value="23" data-color="#f59e0b" data-value="46 devices">Degraded</data>
    <data value="10" data-color="#dc2626" data-value="20 devices">Offline</data>
    <data value="5" data-color="#9ca3af" data-value="10 devices">Unknown</data>
  </pf-status-bar></div>`,
};
export default meta;
type Story = StoryObj<BarArgs>;

export const Default: Story = {};
export const Summary: Story = { args: { tooltipMode: 'summary' } };
export const ValuesInside: Story = { args: { showValues: true, segmentGap: 2 } };
export const Small: Story = { args: { size: 'sm' } };
