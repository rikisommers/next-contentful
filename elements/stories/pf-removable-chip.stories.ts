import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-removable-chip';

const meta: Meta = {
  title: 'Utilities/Removable chip',
  component: 'pf-removable-chip',
  parameters: { actions: { handles: ['pf-remove'] } },
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<ul class="pf-chips" aria-label="Filters">
    <li><pf-removable-chip value="ts">TypeScript</pf-removable-chip></li>
    <li><pf-removable-chip value="lit">Lit</pf-removable-chip></li>
    <li><pf-removable-chip value="css">CSS</pf-removable-chip></li>
  </ul>`,
};
export const Disabled: Story = {
  render: () => html`<ul class="pf-chips" aria-label="Filters"><li><pf-removable-chip disabled>Locked</pf-removable-chip></li></ul>`,
};
