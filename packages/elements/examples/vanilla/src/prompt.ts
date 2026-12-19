/**
 * The prompt page's canned assistant: answers a sent message by typing, then streaming a Markdown
 * reply a few words at a time, as a server would. Stop ends the stream.
 */
import type { PfPromptContainer } from '../../../src/pf-prompt-container';
import type { PfPromptThread } from '../../../src/pf-prompt-thread';
import { ChatDemo } from '../../../stories/mock/chat-demo';

new ChatDemo(document.querySelector<HTMLElement>('#chat-panel-demo')!);

const ANSWER = `Here's how I'd lay that out:

1. A **header** with the page title and actions
2. A \`pf-table\` for the list, with filters above it
3. A side panel for the details of the row picked

| Part | Element |
| --- | --- |
| Filters | \`pf-filter-form\` |
| Details | \`pf-side-panel\` |

Want the markup for any of these?`;

const chat = document.querySelector<PfPromptContainer>('#chat')!;
let timer: ReturnType<typeof setTimeout> | undefined;

const stop = (): void => {
  clearTimeout(timer);
  chat.loading = false;
};

chat.addEventListener('pf-submit', () => {
  chat.loading = true;
  const words = ANSWER.match(/\s*\S+/g) ?? [];
  timer = setTimeout(async () => {
    chat.loading = false;
    await chat.addMessage('assistant', '');
    const step = async (): Promise<void> => {
      const next = words.splice(0, 3).join('');
      if (!next) return;
      await chat.appendToLastMessage(next);
      timer = setTimeout(step, 120);
    };
    step();
  }, 900);
});
chat.addEventListener('pf-stop', stop);
chat.addEventListener('pf-new-thread', stop);

const thread = document.querySelector<PfPromptThread>('#thread-demo')!;
thread.messages = [
  { id: 't1', role: 'user', name: 'You', content: 'What does the stepper do?' },
  { id: 't2', role: 'assistant', content: 'It shows the steps of a process and where you are, with **Back** and **Next** when you add `controls`.', score: 1 },
  { id: 't3', role: 'user', name: 'You', content: 'And the time range picker?' },
  { id: 't4', role: 'assistant', content: '', error: true, errorMessage: 'The answer could not be loaded.' },
];
