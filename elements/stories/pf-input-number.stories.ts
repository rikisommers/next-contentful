import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-input-number';

interface NumberArgs {
  label: string; value: string; min: number | undefined; max: number | undefined; step: number | undefined; decimalPlaces: number;
  hideButtons: boolean; hintText: string; required: boolean; readonly: boolean; disabled: boolean; invalid: boolean; errorText: string;
}

const meta: Meta<NumberArgs> = {
  title: 'Form Controls/Input number',
  component: 'pf-input-number',
  args: { label: 'Seats', value: '2', min: 1, max: 10, step: undefined, decimalPlaces: 0, hideButtons: false, hintText: '', required: false, readonly: false, disabled: false, invalid: false, errorText: 'Too many seats' },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-input-number style="max-width: 14rem" label=${a.label} value=${a.value || nothing} min=${a.min ?? nothing} max=${a.max ?? nothing}
    step=${a.step ?? nothing} decimal-places=${a.decimalPlaces} ?hide-buttons=${a.hideButtons} hint-text=${a.hintText || nothing}
    error-text=${a.errorText || nothing} ?required=${a.required} ?readonly=${a.readonly} ?disabled=${a.disabled} ?invalid=${a.invalid}></pf-input-number>`,
};
export default meta;
type Story = StoryObj<NumberArgs>;

export const Default: Story = {};
export const Decimals: Story = { args: { label: 'Rate', value: '2.5', min: 0, max: 5, step: 0.5, decimalPlaces: 1, hintText: 'Steps of 0.5' } };
export const NoButtons: Story = { args: { hideButtons: true } };
export const AtTheLimit: Story = { args: { value: '10' } };
export const Invalid: Story = { args: { invalid: true } };
export const ReadOnly: Story = { args: { readonly: true } };
export const Disabled: Story = { args: { disabled: true } };
