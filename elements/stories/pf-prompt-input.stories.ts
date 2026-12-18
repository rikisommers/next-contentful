import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-prompt-input';

interface InputArgs { label: string; hintText: string; infoText: string; errorText: string; placeholder: string; maxHeight: number; maxLength: number; inProgress: boolean; value: string; disabled: boolean }

const meta: Meta<InputArgs> = {
  title: 'Prompt/Input',
  component: 'pf-prompt-input',
  args: { label: '', hintText: '', infoText: '', errorText: '', placeholder: 'Enter your message...', maxHeight: 240, maxLength: 2000, inProgress: false, value: '', disabled: false },
  parameters: { actions: { handles: ['pf-change', 'pf-submit', 'pf-stop'] } },
  render: (a) => html`<div style="max-width:40rem"><pf-prompt-input label=${a.label || nothing} hint-text=${a.hintText || nothing} info-text=${a.infoText || nothing}
    error-text=${a.errorText || nothing} placeholder=${a.placeholder} max-height=${a.maxHeight} max-length=${a.maxLength} ?in-progress=${a.inProgress}
    .value=${a.value} ?disabled=${a.disabled}></pf-prompt-input></div>`,
};
export default meta;
type Story = StoryObj<InputArgs>;

export const Default: Story = {};
export const Labelled: Story = { args: { label: 'Message', hintText: 'Enter sends, Shift+Enter adds a line.', infoText: 'Messages are kept for 30 days.' } };
export const InProgress: Story = { args: { inProgress: true } };
export const TooLong: Story = { args: { maxLength: 20, value: 'This message is longer than twenty characters.', errorText: 'Keep it under 20 characters.' } };
export const Disabled: Story = { args: { disabled: true } };
export const WithActions: Story = {
  render: () => html`<div style="max-width:40rem"><pf-prompt-input accessible-label="Message">
    <button slot="actions-start" type="button">Attach</button>
    <span slot="footer" style="font-size:.75rem">Answers can be wrong.</span>
  </pf-prompt-input></div>`,
};
