import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-ticker';

interface TickerArgs { text: string; speed: number; repetitions: number; paused: boolean }

const meta: Meta<TickerArgs> = {
  title: 'Feedback/Ticker',
  component: 'pf-ticker',
  args: { text: "Let's make something great", speed: 20, repetitions: 4, paused: false },
  parameters: { actions: { handles: ['pf-toggle'] } },
  render: (a) => html`<pf-ticker speed=${a.speed} repetitions=${a.repetitions} ?paused=${a.paused}>${a.text}</pf-ticker>`,
};
export default meta;
type Story = StoryObj<TickerArgs>;

export const Default: Story = {};
export const Fast: Story = { args: { speed: 8 } };
export const Paused: Story = { args: { paused: true } };
