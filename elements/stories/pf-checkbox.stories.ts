import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-checkbox';

interface CheckboxArgs { label: string; hintText: string; checked: boolean; indeterminate: boolean; disabled: boolean; required: boolean }

const meta: Meta<CheckboxArgs> = {
  title: 'Form Controls/Checkbox',
  component: 'pf-checkbox',
  args: { label: 'Email me updates', hintText: '', checked: false, indeterminate: false, disabled: false, required: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-checkbox label=${a.label} hint-text=${a.hintText || nothing} ?checked=${a.checked} ?indeterminate=${a.indeterminate}
    ?disabled=${a.disabled} ?required=${a.required}></pf-checkbox>`,
};
export default meta;
type Story = StoryObj<CheckboxArgs>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const WithHint: Story = { args: { hintText: 'About once a month' } };
export const Indeterminate: Story = { args: { label: 'All files', indeterminate: true } };
export const Disabled: Story = { args: { disabled: true, checked: true } };
