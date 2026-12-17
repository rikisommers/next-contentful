import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-toggle-switch';

interface SwitchArgs { label: string; hintText: string; checked: boolean; labelPosition: 'before' | 'after'; hideLabel: boolean; disabled: boolean }

const meta: Meta<SwitchArgs> = {
  title: 'Form Controls/Toggle switch',
  component: 'pf-toggle-switch',
  args: { label: 'Wi-Fi', hintText: '', checked: false, labelPosition: 'before', hideLabel: false, disabled: false },
  argTypes: { labelPosition: { control: 'inline-radio', options: ['before', 'after'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-toggle-switch label=${a.label} hint-text=${a.hintText || nothing} ?checked=${a.checked}
    label-position=${a.labelPosition} ?hide-label=${a.hideLabel} ?disabled=${a.disabled}></pf-toggle-switch>`,
};
export default meta;
type Story = StoryObj<SwitchArgs>;

export const Default: Story = {};
export const On: Story = { args: { checked: true } };
export const LabelAfter: Story = { args: { labelPosition: 'after', checked: true } };
export const WithHint: Story = { args: { hintText: 'Joins known networks' } };
export const HiddenLabel: Story = { args: { hideLabel: true } };
export const Disabled: Story = { args: { disabled: true, checked: true } };
