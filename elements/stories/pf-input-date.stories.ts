import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-input-date';

interface DateArgs { label: string; value: string; min: string; max: string; hintText: string; required: boolean; readonly: boolean; disabled: boolean }

const meta: Meta<DateArgs> = {
  title: 'Form Controls/Input date',
  component: 'pf-input-date',
  args: { label: 'Start', value: '', min: '', max: '', hintText: '', required: false, readonly: false, disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-input-date style="max-width: 14rem" label=${a.label} value=${a.value || nothing} min=${a.min || nothing} max=${a.max || nothing}
    hint-text=${a.hintText || nothing} ?required=${a.required} ?readonly=${a.readonly} ?disabled=${a.disabled}></pf-input-date>`,
};
export default meta;
type Story = StoryObj<DateArgs>;

export const Default: Story = {};
export const WithRange: Story = { args: { min: '2026-01-01', max: '2026-12-31', hintText: 'Within 2026' } };
export const OutOfRange: Story = {
  args: { value: '2025-06-01', min: '2026-01-01', max: '2026-12-31' },
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('pf-input-date')!.shadowRoot!.querySelector('input')!;
    input.dispatchEvent(new Event('blur'));
  },
};
export const ReadOnly: Story = { args: { value: '2026-03-14', readonly: true } };
export const Disabled: Story = { args: { value: '2026-03-14', disabled: true } };
