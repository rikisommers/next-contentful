import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-chip';
import '../components/pf-removable-chip';

interface ChipArgs { text: string; href: string; toggle: boolean; selected: boolean; size: 'md' | 'sm'; disabled: boolean }

const meta: Meta<ChipArgs> = {
  title: 'Utilities/Chip',
  component: 'pf-chip',
  args: { text: 'TypeScript', href: '', toggle: false, selected: false, size: 'md', disabled: false },
  argTypes: { size: { control: 'inline-radio', options: ['md', 'sm'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-chip href=${a.href || nothing} ?toggle=${a.toggle} ?selected=${a.selected} size=${a.size} ?disabled=${a.disabled}>${a.text}</pf-chip>`,
};
export default meta;
type Story = StoryObj<ChipArgs>;

export const Default: Story = {};
export const Link: Story = { args: { text: 'Lit', href: '#lit' } };
export const Toggle: Story = { args: { text: 'Open issues', toggle: true } };
export const Selected: Story = { args: { selected: true } };
export const Small: Story = { args: { size: 'sm' } };
export const Group: Story = {
  render: () => html`<pf-chip-group label="Skills">
    <pf-chip>TypeScript</pf-chip>
    <pf-chip href="#lit">Lit</pf-chip>
    <pf-chip selected>CSS</pf-chip>
    <pf-chip toggle>Accessibility</pf-chip>
    <pf-removable-chip>Design systems</pf-removable-chip>
  </pf-chip-group>`,
};
export const WithIcon: Story = {
  render: () => html`<pf-chip><svg slot="icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="5"/></svg>Online</pf-chip>`,
};
