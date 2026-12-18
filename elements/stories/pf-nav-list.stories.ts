import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-nav-list';
import type { NavListItem } from '../components/pf-nav-list';

interface NavListArgs { label: string; value: string; bordered: boolean }

const icon = (value: string) => html`<svg slot=${`icon-${value}`} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="2"/></svg>`;

const meta: Meta<NavListArgs> = {
  title: 'Navigation/Nav list',
  component: 'pf-nav-list',
  args: { label: 'Accounts', value: 'main', bordered: false },
  parameters: { actions: { handles: ['pf-change', 'pf-info'] } },
  render: (a) => html`<pf-nav-list label=${a.label} value=${a.value} ?bordered=${a.bordered} style="max-width:20rem">
    <option value="main" data-subtitle="Everyday spending">Main</option>
    <option value="savings" data-badge="2" data-badge-tooltip="Two new deposits" data-info>Savings</option>
    <option value="travel" data-tooltip="Used abroad">Travel</option>
    <option value="closed" disabled>Closed</option>
    ${icon('main')}${icon('savings')}${icon('travel')}${icon('closed')}
  </pf-nav-list>`,
};
export default meta;
type Story = StoryObj<NavListArgs>;

export const Default: Story = {};
export const Bordered: Story = { args: { bordered: true } };
const devices: NavListItem[] = [
  { value: 'r1', label: 'Router', prefix: '01', subtitle: 'Online', info: true },
  { value: 's1', label: 'Switch', prefix: '02', subtitle: 'Online' },
  { value: 'a1', label: 'Access point', prefix: '03', subtitle: 'Offline', badge: '!', badgeTooltip: 'Not seen for an hour' },
];
export const FromScript: Story = {
  render: () => html`<pf-nav-list label="Devices" value="r1" bordered .options=${devices} style="max-width:20rem">
    <h3 slot="header" style="margin:0 0 .5rem">Devices</h3>
  </pf-nav-list>`,
};
