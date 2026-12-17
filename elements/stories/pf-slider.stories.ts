import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-slider';

interface SliderArgs { label: string; value: number; min: number; max: number; step: number; suffix: string; hideLabel: boolean; hideValue: boolean; disabled: boolean }

const meta: Meta<SliderArgs> = {
  title: 'Form Controls/Slider',
  component: 'pf-slider',
  args: { label: 'Volume', value: 50, min: 0, max: 100, step: 1, suffix: '%', hideLabel: false, hideValue: false, disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-slider label=${a.label} value=${a.value} min=${a.min} max=${a.max} step=${a.step} suffix=${a.suffix || nothing}
    ?hide-label=${a.hideLabel} ?hide-value=${a.hideValue} ?disabled=${a.disabled}></pf-slider>`,
};
export default meta;
type Story = StoryObj<SliderArgs>;

export const Default: Story = {};
export const Steps: Story = { args: { label: 'Columns', value: 4, min: 1, max: 12, step: 1, suffix: '' } };
export const HiddenValue: Story = { args: { hideValue: true } };
export const Disabled: Story = { args: { disabled: true } };
