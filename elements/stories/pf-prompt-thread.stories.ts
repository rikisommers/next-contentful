import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-prompt-thread';
import type { PromptMessage } from '../components/pf-prompt-message';

interface ThreadArgs { loading: boolean; assistantName: string; noVote: boolean; noCopy: boolean; editable: boolean; animation: 'none' | 'fade' | 'words' }

const MESSAGES: PromptMessage[] = [
  { id: '1', role: 'user', name: 'You', content: 'What does the stepper do?' },
  { id: '2', role: 'assistant', content: 'It shows the steps of a process and **where you are**, with Back and Next when you add `controls`.', score: 1 },
  { id: '3', role: 'user', name: 'You', content: 'And the time range picker?' },
  { id: '4', role: 'assistant', content: '', error: true, errorMessage: 'The answer could not be loaded.' },
];

const meta: Meta<ThreadArgs> = {
  title: 'Prompt/Thread',
  component: 'pf-prompt-thread',
  args: { loading: false, assistantName: 'Assistant', noVote: false, noCopy: false, editable: true, animation: 'words' },
  argTypes: { animation: { control: 'inline-radio', options: ['words', 'fade', 'none'] } },
  parameters: { actions: { handles: ['pf-copy', 'pf-vote', 'pf-retry', 'pf-edit'] } },
  render: (a) => html`<pf-prompt-thread style="height:24rem;max-width:40rem" .messages=${MESSAGES} ?loading=${a.loading} assistant-name=${a.assistantName}
    ?no-vote=${a.noVote} ?no-copy=${a.noCopy} ?editable=${a.editable} animation=${a.animation}></pf-prompt-thread>`,
};
export default meta;
type Story = StoryObj<ThreadArgs>;

export const Default: Story = {};
export const Typing: Story = { args: { loading: true } };
export const NoActions: Story = { args: { noVote: true, noCopy: true, editable: false } };
export const Empty: Story = {
  render: () => html`<pf-prompt-thread style="height:12rem;max-width:40rem"><p slot="empty">No messages yet. Ask something.</p></pf-prompt-thread>`,
};
