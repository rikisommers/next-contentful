import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-prompt-container';
import type { PfPromptContainer } from '../components/pf-prompt-container';

interface ContainerArgs { placeholder: string; assistantName: string; loading: boolean; disabled: boolean; noNewThread: boolean; maxMessageLength: number; noVote: boolean; noCopy: boolean; editable: boolean; animation: 'none' | 'fade' | 'words' }

const ANSWER = 'Use **`pf-card`** with `href` for a card that links, and put its actions in the `card-header-actions` slot.';

/** Answers every message with a canned reply, streamed three words at a time. */
const answer = (event: Event): void => {
  const chat = event.currentTarget as PfPromptContainer;
  const words = ANSWER.match(/\s*\S+/g) ?? [];
  chat.loading = true;
  setTimeout(async () => {
    chat.loading = false;
    await chat.addMessage('assistant', '');
    const step = async (): Promise<void> => {
      const next = words.splice(0, 3).join('');
      if (next && (await chat.appendToLastMessage(next))) setTimeout(step, 120);
    };
    step();
  }, 800);
};

const meta: Meta<ContainerArgs> = {
  title: 'Prompt/Container',
  component: 'pf-prompt-container',
  args: { placeholder: 'Type your message here...', assistantName: 'Guide', loading: false, disabled: false, noNewThread: false, maxMessageLength: 2000, noVote: false, noCopy: false, editable: false, animation: 'words' },
  argTypes: { animation: { control: 'inline-radio', options: ['words', 'fade', 'none'] } },
  parameters: { actions: { handles: ['pf-submit', 'pf-stop', 'pf-new-thread', 'pf-copy', 'pf-vote', 'pf-retry', 'pf-edit'] } },
  render: (a) => html`<pf-prompt-container style="height:30rem;max-width:40rem" placeholder=${a.placeholder} assistant-name=${a.assistantName || nothing}
    ?loading=${a.loading} ?disabled=${a.disabled} ?no-new-thread=${a.noNewThread} max-message-length=${a.maxMessageLength}
    ?no-vote=${a.noVote} ?no-copy=${a.noCopy} ?editable=${a.editable} animation=${a.animation} @pf-submit=${answer}>
    <p slot="empty">Ask about the components.</p>
  </pf-prompt-container>`,
};
export default meta;
type Story = StoryObj<ContainerArgs>;

export const Default: Story = {};
export const WithHistory: Story = {
  render: () => html`<pf-prompt-container style="height:30rem;max-width:40rem" assistant-name="Guide" editable @pf-submit=${answer}
    .messages=${[
      { id: '1', role: 'user', name: 'You', content: 'How do I make a card link?' },
      { id: '2', role: 'assistant', content: ANSWER },
    ]}></pf-prompt-container>`,
};
export const Disabled: Story = { args: { disabled: true } };
