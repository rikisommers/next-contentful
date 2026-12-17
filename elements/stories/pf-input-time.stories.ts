import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-input-time';

interface TimeArgs { label: string; value: string; min: string; max: string; step: number | undefined; required: boolean; readonly: boolean; disabled: boolean }

const meta: Meta<TimeArgs> = {
  title: 'Form Controls/Input time',
  component: 'pf-input-time',
  args: { label: 'Opens', value: '09:00', min: '', max: '', step: undefined, required: false, readonly: false, disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-input-time style="max-width: 12rem" label=${a.label} value=${a.value || nothing} min=${a.min || nothing} max=${a.max || nothing}
    step=${a.step ?? nothing} ?required=${a.required} ?readonly=${a.readonly} ?disabled=${a.disabled}></pf-input-time>`,
};
export default meta;
type Story = StoryObj<TimeArgs>;

export const Default: Story = {};
export const WithRange: Story = { args: { min: '08:00', max: '18:30' } };
export const Seconds: Story = { args: { value: '09:00:30', step: 1 } };
export const OutOfRange: Story = {
  args: { value: '19:00', min: '08:00', max: '18:30' },
  play: async ({ canvasElement }) => {
    canvasElement.querySelector('pf-input-time')!.shadowRoot!.querySelector('input')!.dispatchEvent(new Event('blur'));
  },
};
export const Disabled: Story = { args: { disabled: true } };
