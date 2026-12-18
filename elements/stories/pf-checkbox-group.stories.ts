import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-checkbox-group';

interface GroupArgs {
  label: string; hintText: string; infoText: string; errorText: string; value: string; layout: 'column' | 'row' | 'grid';
  required: boolean; disabled: boolean; invalid: boolean;
}

const meta: Meta<GroupArgs> = {
  title: 'Form Controls/Checkbox group',
  component: 'pf-checkbox-group',
  args: { label: 'Toppings', hintText: '', infoText: '', errorText: 'Pick at least one', value: 'cheese', layout: 'column', required: false, disabled: false, invalid: false },
  argTypes: { layout: { control: 'inline-radio', options: ['column', 'row', 'grid'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-checkbox-group label=${a.label} hint-text=${a.hintText || nothing} info-text=${a.infoText || nothing}
    error-text=${a.errorText || nothing} value=${a.value} layout=${a.layout} ?required=${a.required} ?disabled=${a.disabled} ?invalid=${a.invalid}>
    <pf-checkbox value="cheese" label="Cheese"></pf-checkbox>
    <pf-checkbox value="olives" label="Olives"></pf-checkbox>
    <pf-checkbox value="basil" label="Basil" hint-text="Fresh from the garden"></pf-checkbox>
    <pf-checkbox value="chilli" label="Chilli" disabled></pf-checkbox>
  </pf-checkbox-group>`,
};
export default meta;
type Story = StoryObj<GroupArgs>;

export const Default: Story = {};
export const WithHelp: Story = { args: { hintText: 'Pick any', infoText: 'Each is a dollar extra', required: true } };
export const Row: Story = { args: { layout: 'row' } };
export const Grid: Story = { args: { layout: 'grid' } };
export const Invalid: Story = { args: { value: '', required: true, invalid: true } };
export const Disabled: Story = { args: { disabled: true } };
export const FromOptions: Story = {
  render: () => html`<pf-checkbox-group label="Sizes" layout="row" .options=${[
    { value: 's', label: 'Small' }, { value: 'm', label: 'Medium', checked: true }, { value: 'l', label: 'Large', disabled: true },
  ]}></pf-checkbox-group>`,
};
