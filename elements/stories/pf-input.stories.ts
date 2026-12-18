import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-input';

interface InputArgs {
  type: 'text' | 'email' | 'password' | 'url' | 'tel';
  label: string; hideLabel: boolean; value: string; placeholder: string; hintText: string; infoText: string; errorText: string;
  required: boolean; readonly: boolean; disabled: boolean; invalid: boolean; clearable: boolean; maxlength: number | undefined;
}

const meta: Meta<InputArgs> = {
  title: 'Form Controls/Input',
  component: 'pf-input',
  args: {
    type: 'text', label: 'Name', hideLabel: false, value: '', placeholder: '', hintText: '', infoText: '', errorText: 'Enter your name',
    required: false, readonly: false, disabled: false, invalid: false, clearable: false, maxlength: undefined,
  },
  argTypes: { type: { control: 'select', options: ['text', 'email', 'password', 'url', 'tel'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-input style="max-width: 20rem" type=${a.type} label=${a.label} ?hide-label=${a.hideLabel} value=${a.value || nothing}
    placeholder=${a.placeholder || nothing} hint-text=${a.hintText || nothing} info-text=${a.infoText || nothing} error-text=${a.errorText || nothing}
    maxlength=${a.maxlength ?? nothing} ?required=${a.required} ?readonly=${a.readonly} ?disabled=${a.disabled} ?invalid=${a.invalid}
    ?clearable=${a.clearable}></pf-input>`,
};
export default meta;
type Story = StoryObj<InputArgs>;

export const Default: Story = {};
export const WithHelp: Story = { args: { hintText: 'As on your passport', infoText: 'Used on invoices', required: true } };
export const Email: Story = { args: { type: 'email', label: 'Email', placeholder: 'name@example.com' } };
export const Password: Story = { args: { type: 'password', label: 'Password', value: 'secret' } };
export const Clearable: Story = { args: { value: 'Ada Lovelace', clearable: true } };
export const Invalid: Story = { args: { invalid: true, required: true } };
export const ReadOnly: Story = { args: { value: 'Ada Lovelace', readonly: true, required: true } };
export const Disabled: Story = { args: { value: 'Ada Lovelace', disabled: true } };
export const HiddenLabel: Story = { args: { hideLabel: true, placeholder: 'Name' } };
export const WithActions: Story = {
  render: () => html`<pf-input style="max-width: 20rem" label="Website" type="url" value="https://example.com"
    ><button slot="input-actions" type="button" style="font: inherit; background: none; border: 0; cursor: pointer">Open</button></pf-input>`,
};
