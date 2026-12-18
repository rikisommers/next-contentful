import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-removable-chip';
import '../components/pf-chip';

const meta: Meta = {
  title: 'Utilities/Removable chip',
  component: 'pf-removable-chip',
  parameters: { actions: { handles: ['pf-remove'] } },
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<pf-chip-group label="Filters">
    <pf-removable-chip value="ts">TypeScript</pf-removable-chip>
    <pf-removable-chip value="lit">Lit</pf-removable-chip>
    <pf-removable-chip value="css">CSS</pf-removable-chip>
  </pf-chip-group>`,
};
export const Disabled: Story = {
  render: () => html`<pf-chip-group label="Filters"><pf-removable-chip disabled>Locked</pf-removable-chip></pf-chip-group>`,
};
