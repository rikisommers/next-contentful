import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-health-dot';

interface DotArgs { status: 'good' | 'warning' | 'bad'; size: 'sm' | 'md' | 'lg'; label: string }

const meta: Meta<DotArgs> = {
  title: 'Feedback/Health dot',
  component: 'pf-health-dot',
  args: { status: 'good', size: 'md', label: '' },
  argTypes: {
    status: { control: 'inline-radio', options: ['good', 'warning', 'bad'] },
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
  </ul>`,
};
export const Sizes: Story = {
  render: () => html`<pf-health-dot size="sm"></pf-health-dot> <pf-health-dot></pf-health-dot> <pf-health-dot size="lg"></pf-health-dot>`,
};
