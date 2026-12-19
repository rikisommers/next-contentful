import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { AppDemo, type AppDemoOptions } from './mock/app-demo';

/**
 * The live chat's layout (#172), with mock data: the chat in the app's one sidebar (a right-hand
 * `pf-sidebar` whose tabs switch between the chat and the token editor), and the page beside it a
 * `pf-canvas` that opens with an About page as tiles. An answer replaces them, its tiles streaming
 * in; pressing an earlier answer brings its tiles back. On a phone (640px or narrower) the chat
 * opens as a screen of its own (Ask), answers streaming inside their messages. The example app's App page is the
 * same demo.
 */
interface AppArgs { width: number }

const demo = (options: AppDemoOptions, width: number): HTMLElement => {
  const host = document.createElement('div');
  host.style.cssText = `height:44rem;width:${width}px;max-width:100%;border:1px dashed #8886;overflow:hidden`;
  new AppDemo(host, options);
  return host;
};

const meta: Meta<AppArgs> = {
  title: 'Prompt/Chat app',
  parameters: { layout: 'padded', actions: { handles: ['pf-submit', 'pf-stop', 'pf-new-thread', 'pf-toggle', 'pf-change'] } },
  args: { width: 1280 },
  argTypes: { width: { control: { type: 'range', min: 360, max: 1600, step: 20 }, description: 'The app width: 640px or narrower is the phone layout.' } },
};
export default meta;
type Story = StoryObj<AppArgs>;

/** The page before any question (About tiles), the chat open beside it. Press a suggested question. */
export const Start: Story = { render: (a) => demo({}, a.width) };
/** After two questions: the newest answer is on the canvas; press the other to bring it back. */
export const Answered: Story = { render: (a) => demo({ history: ['Summarise a recent project', 'What has been built for data-heavy products?'] }, a.width) };
/** The sidebar on its other tab: the token editor. */
export const Tokens: Story = { render: (a) => demo({ tab: 'tokens' }, a.width) };
/** A phone: the page shows About; Ask opens the chat as a screen of its own, answers stream inside it, and Back returns. */
export const Phone: Story = { args: { width: 375 }, render: (a) => demo({ history: ['Summarise a recent project'] }, a.width) };
