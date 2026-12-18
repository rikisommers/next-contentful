import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-textarea';

interface TextareaArgs { label: string; value: string; placeholder: string; minRows: number; maxRows: number; maxlength: number | undefined; required: boolean; readonly: boolean; disabled: boolean; invalid: boolean; errorText: string }

const meta: Meta<TextareaArgs> = {
  title: 'Form Controls/Textarea',
  component: 'pf-textarea',
  args: { label: 'Notes', value: '', placeholder: 'Anything else', minRows: 2, maxRows: 6, maxlength: undefined, required: false, readonly: false, disabled: false, invalid: false, errorText: 'Keep it shorter' },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-textarea style="max-width: 24rem" label=${a.label} .value=${a.value} placeholder=${a.placeholder || nothing}
    min-rows=${a.minRows} max-rows=${a.maxRows} maxlength=${a.maxlength ?? nothing} error-text=${a.errorText || nothing}
    ?required=${a.required} ?readonly=${a.readonly} ?disabled=${a.disabled} ?invalid=${a.invalid}></pf-textarea>`,
};
export default meta;
type Story = StoryObj<TextareaArgs>;

export const Default: Story = {};
export const Grown: Story = { args: { value: 'One\nTwo\nThree\nFour' } };
export const Scrolls: Story = { args: { value: Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join('\n') } };
export const Invalid: Story = { args: { invalid: true, value: 'Too long' } };
export const ReadOnly: Story = { args: { readonly: true, value: 'Read only text' } };
