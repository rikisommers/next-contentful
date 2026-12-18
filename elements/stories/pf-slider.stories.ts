import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-slider';

interface SliderArgs { label: string; value: number; min: number; max: number; step: number; suffix: string; hideLabel: boolean; hideValue: boolean; disabled: boolean; readonly: boolean; numberInput: boolean; inputPosition: 'after' | 'before'; showMinmax: boolean; ticks: boolean; hintText: string }

const meta: Meta<SliderArgs> = {
  title: 'Form Controls/Slider',
  component: 'pf-slider',
  args: { label: 'Volume', value: 50, min: 0, max: 100, step: 1, suffix: '%', hideLabel: false, hideValue: false, disabled: false, readonly: false, numberInput: false, inputPosition: 'after', showMinmax: false, ticks: false, hintText: '' },
  argTypes: { inputPosition: { control: 'inline-radio', options: ['after', 'before'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-slider label=${a.label} value=${a.value} min=${a.min} max=${a.max} step=${a.step} suffix=${a.suffix || nothing}
    ?hide-label=${a.hideLabel} ?hide-value=${a.hideValue} ?disabled=${a.disabled} ?readonly=${a.readonly}
    ?number-input=${a.numberInput} input-position=${a.inputPosition} ?show-minmax=${a.showMinmax} ?ticks=${a.ticks}
    hint-text=${a.hintText || nothing} style="--pf-slider-width:200px"></pf-slider>`,
};
export default meta;
type Story = StoryObj<SliderArgs>;

export const Default: Story = {};
export const Steps: Story = { args: { label: 'Columns', value: 4, min: 1, max: 12, step: 1, suffix: '' } };
export const HiddenValue: Story = { args: { hideValue: true } };
export const Disabled: Story = { args: { disabled: true } };
export const NumberInput: Story = { args: { numberInput: true } };
export const NumberInputBefore: Story = { args: { numberInput: true, inputPosition: 'before' } };
export const MinMaxAndTicks: Story = { args: { showMinmax: true, ticks: true, step: 10, suffix: '' } };
export const Readonly: Story = { args: { readonly: true } };
export const WithHelp: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:28rem">
    <pf-slider label="Budget" value="40" required hint-text="Per month" info-text="Spending stops at this amount." style="--pf-slider-width:200px"></pf-slider>
    <pf-slider label="Budget" value="90" warning-text="Close to the limit" style="--pf-slider-width:200px"></pf-slider>
    <pf-slider label="Budget" value="120" max="150" invalid error-text="Over the limit" style="--pf-slider-width:200px"></pf-slider>
  </div>`,
};
