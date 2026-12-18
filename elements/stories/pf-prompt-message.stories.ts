import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-prompt-message';

interface MessageArgs { sender: 'user' | 'assistant'; content: string; name: string; loading: boolean; error: boolean; errorMessage: string; score: -1 | 0 | 1; votable: boolean; copyable: boolean; editable: boolean; animation: 'none' | 'fade' | 'words' }

const MARKDOWN = `Two ways to **group controls**:

1. \`pf-control-group\` joins them into one bar
2. A \`fieldset\` with a legend names them

> Pick the bar when the controls act together.

\`\`\`html
<pf-control-group label="Text style">…</pf-control-group>
\`\`\``;

const meta: Meta<MessageArgs> = {
  title: 'Prompt/Message',
  component: 'pf-prompt-message',
  args: { sender: 'assistant', content: MARKDOWN, name: 'Assistant', loading: false, error: false, errorMessage: '', score: 0, votable: true, copyable: true, editable: false, animation: 'words' },
  argTypes: {
    sender: { control: 'inline-radio', options: ['user', 'assistant'] },
    score: { control: 'inline-radio', options: [-1, 0, 1] },
    animation: { control: 'inline-radio', options: ['words', 'fade', 'none'] },
  },
  parameters: { actions: { handles: ['pf-copy', 'pf-vote', 'pf-retry', 'pf-edit'] } },
  render: (a) => html`<pf-prompt-message sender=${a.sender} .content=${a.content} name=${a.name || nothing} ?loading=${a.loading} ?error=${a.error}
    error-message=${a.errorMessage || nothing} .score=${a.score} ?votable=${a.votable} ?copyable=${a.copyable} ?editable=${a.editable}
    message-id="m1" animation=${a.animation}></pf-prompt-message>`,
};
export default meta;
type Story = StoryObj<MessageArgs>;

export const Assistant: Story = {};
export const User: Story = { args: { sender: 'user', name: 'You', content: 'How do I group controls?\nWith a shared border?', editable: true } };
export const Typing: Story = { args: { loading: true } };
export const ErrorState: Story = { args: { error: true, errorMessage: 'The answer could not be loaded.' } };
export const Voted: Story = { args: { score: 1, animation: 'none' } };
export const FromServerHtml: Story = {
  render: () => html`<pf-prompt-message name="You">This text is the tag's content, so it's in the server HTML.</pf-prompt-message>`,
};
