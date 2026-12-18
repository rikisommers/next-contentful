import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-health-dot';
import '../components/pf-table';

interface DotArgs { status: 'good' | 'warning' | 'bad' | 'disabled'; size: 'sm' | 'md' | 'lg'; label: string }

const meta: Meta<DotArgs> = {
  title: 'Feedback/Health dot',
  component: 'pf-health-dot',
  args: { status: 'good', size: 'md', label: '' },
  argTypes: {
    status: { control: 'inline-radio', options: ['good', 'warning', 'bad', 'disabled'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  render: (a) => html`<pf-health-dot status=${a.status} size=${a.size} label=${a.label || nothing}></pf-health-dot>`,
};
export default meta;
type Story = StoryObj<DotArgs>;

export const Default: Story = {};
export const States: Story = {
  render: () => html`<ul style="list-style:none;padding:0;display:grid;gap:.5rem">
    <li><pf-health-dot></pf-health-dot> Gateway</li>
    <li><pf-health-dot status="warning"></pf-health-dot> Switch 2</li>
    <li><pf-health-dot status="bad"></pf-health-dot> Access point 4</li>
    <li><pf-health-dot status="disabled"></pf-health-dot> Spare port</li>
  </ul>`,
};
export const Sizes: Story = {
  render: () => html`<pf-health-dot size="sm"></pf-health-dot> <pf-health-dot></pf-health-dot> <pf-health-dot size="lg"></pf-health-dot>`,
};
/** `display="bar"`: a row's status down the left edge of its cell. */
export const BarInATable: Story = {
  name: 'Bar in a table',
  render: () => html`<pf-table><table><caption>Devices</caption>
    <thead><tr><th>Device</th><th>Model</th></tr></thead>
    <tbody>
      <tr><td><pf-health-dot display="bar"></pf-health-dot>Gateway</td><td>Edge 2</td></tr>
      <tr><td><pf-health-dot display="bar" status="warning"></pf-health-dot>Switch</td><td>Core 8</td></tr>
      <tr><td><pf-health-dot display="bar" status="bad"></pf-health-dot>Access point 4</td><td>Air 6</td></tr>
      <tr><td><pf-health-dot display="bar" status="disabled"></pf-health-dot>Spare</td><td>Air 6</td></tr>
    </tbody></table></pf-table>`,
};
