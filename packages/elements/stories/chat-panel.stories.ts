import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ChatDemo, type ChatDemoOptions } from './mock/chat-demo';

/**
 * The chat panel, with mock data: a resizable `pf-side-panel` holding a `pf-prompt-container`,
 * whose answers are `pf-canvas` tiles in each message (chat view) or beside the thread (canvas
 * view). Type a question, or press a suggested one: answers stream in tile by tile. A question with
 * "limit", "busy" or "declined" in it shows that error; one about anything else gets a line of text.
 */
interface PanelArgs { width: number }

const demo = (options: ChatDemoOptions, width?: number): HTMLElement => {
  const host = document.createElement('div');
  host.style.cssText = `position:relative;height:40rem;width:${width ? `${width}px` : '100%'};max-width:100%;overflow:hidden;border:1px dashed #8886`;
  new ChatDemo(host, options);
  return host;
};

const meta: Meta<PanelArgs> = {
  title: 'Prompt/Chat panel',
  parameters: { layout: 'padded', actions: { handles: ['pf-submit', 'pf-stop', 'pf-new-thread', 'pf-retry', 'pf-resize'] } },
  args: { width: 1200 },
  argTypes: { width: { control: { type: 'range', min: 320, max: 1400, step: 20 }, description: 'The page width the panel sits in.' } },
};
export default meta;
type Story = StoryObj<PanelArgs>;

/** The empty panel, with starter questions to press. */
export const Empty: Story = { render: (a) => demo({}, a.width) };
/** A short answer: one tile. */
export const ShortAnswer: Story = { render: (a) => demo({ history: ['Summarise a recent project'] }, a.width) };
/** A long answer: several tiles and sections. */
export const LongAnswer: Story = { render: (a) => demo({ history: ['What has been built for data-heavy products?'] }, a.width) };
/** Press a suggested question to watch tiles stream in, then Stop to cut one short. */
export const Streaming: Story = { render: (a) => demo({ pace: 1200 }, a.width) };
/** An answer stopped part way. */
export const Stopped: Story = { render: (a) => demo({ stopped: 'What has been built for data-heavy products?' }, a.width) };
/** The off-topic reply: a line of text, streamed with `appendToLastMessage`. */
export const TextAnswer: Story = { render: (a) => demo({ offTopic: true }, a.width) };
/** The visitor's question limit was reached. */
export const LimitReached: Story = { render: (a) => demo({ error: 'limit' }, a.width) };
/** The service is busy: retry asks again. */
export const Busy: Story = { render: (a) => demo({ error: 'busy' }, a.width) };
/** The question was declined. */
export const Declined: Story = { render: (a) => demo({ error: 'declined' }, a.width) };
/** A second question: each answer keeps its own canvas. */
export const SecondQuestion: Story = { render: (a) => demo({ history: ['Show me design systems work', 'Summarise a recent project'] }, a.width) };
/** The canvas view: the thread beside the newest answer's tiles. Press an earlier answer to bring its tiles back. */
export const CanvasView: Story = { render: (a) => demo({ view: 'canvas', history: ['Show me design systems work', 'What has been built for data-heavy products?'] }, a.width) };
/** A narrow page: the panel fills it. */
export const Narrow: Story = { args: { width: 480 }, render: (a) => demo({ history: ['Show me design systems work'] }, a.width) };
/** A phone: the panel fills the screen and tiles stack. */
export const Phone: Story = { args: { width: 375 }, parameters: { viewport: { defaultViewport: 'mobile1' } }, render: (a) => demo({ history: ['Show me design systems work'] }, a.width) };
