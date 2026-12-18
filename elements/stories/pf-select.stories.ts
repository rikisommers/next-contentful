import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-select';

interface SelectArgs { label: string; hideLabel: boolean; placeholder: string; multiple: boolean; disabled: boolean; required: boolean }

const options = html`
  <option value="apple">Apple</option>
  <option value="banana" selected>Banana</option>
  <option value="cherry">Cherry</option>
  <option value="durian" disabled>Durian (out of season)</option>
  <optgroup label="Citrus">
    <option value="lemon">Lemon</option>
    <option value="lime">Lime</option>
    <option value="orange">Orange</option>
  </optgroup>`;

const meta: Meta<SelectArgs> = {
  title: 'Form Controls/Select',
  component: 'pf-select',
  args: { label: 'Fruit', hideLabel: false, placeholder: 'Choose a fruit', multiple: false, disabled: false, required: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<div style="max-width:20rem"><pf-select label=${a.label} ?hide-label=${a.hideLabel} placeholder=${a.placeholder || nothing}
    ?multiple=${a.multiple} ?disabled=${a.disabled} ?required=${a.required} name="fruit">${options}</pf-select></div>`,
};
export default meta;
type Story = StoryObj<SelectArgs>;

export const Default: Story = {};
export const Multiple: Story = { args: { multiple: true, label: 'Fruits' } };
export const Disabled: Story = { args: { disabled: true } };
export const Required: Story = { args: { required: true } };
