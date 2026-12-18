import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tooltip';

interface TooltipArgs { position: 'top' | 'right' | 'bottom' | 'left'; align: 'center' | 'start' | 'end'; delay: number; disabled: boolean }

const meta: Meta<TooltipArgs> = {
  title: 'Overlays/Tooltip',
  component: 'pf-tooltip',
  args: { position: 'top', align: 'center', delay: 0, disabled: false },
  argTypes: {
    position: { control: 'inline-radio', options: ['top', 'right', 'bottom', 'left'] },
    align: { control: 'inline-radio', options: ['center', 'start', 'end'] },
  },
  parameters: { actions: { handles: ['pf-toggle'] } },
  render: (a) => html`<div style="padding:5rem"><pf-tooltip position=${a.position} align=${a.align} delay=${a.delay} ?disabled=${a.disabled}>
    <button slot="trigger" type="button" aria-label="Search the site">🔍</button>
    <span>Search <kbd>/</kbd></span>
  </pf-tooltip></div>`,
};
export default meta;
type Story = StoryObj<TooltipArgs>;

export const Default: Story = {};
export const Bottom: Story = { args: { position: 'bottom' } };
export const Delayed: Story = { args: { delay: 500 } };
export const SharedByTriggers: Story = {
  render: () => html`<div style="padding:3rem 6rem;display:flex;gap:1rem">
    <button type="button" data-tooltip="story-shared">Edit</button>
    <button type="button" data-tooltip="story-shared">Delete</button>
    <pf-tooltip id="story-shared"><span>Needs edit rights</span></pf-tooltip>
  </div>`,
};
export const PersistOnClick: Story = {
  render: () => html`<div style="padding:3rem 6rem">
    <pf-tooltip persist-on-click offset="12"><button slot="trigger" type="button" @click=${(e: Event) => {
      const tip = (e.target as HTMLElement).closest('pf-tooltip')!;
      tip.querySelector('span')!.textContent = 'Copied';
    }}>Copy link</button><span>Copy the link</span></pf-tooltip>
  </div>`,
};
