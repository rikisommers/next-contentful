import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-dialog';

interface PanelArgs { heading: string; side: 'right' | 'left'; size: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; backdrop: boolean }

const meta: Meta<PanelArgs> = {
  title: 'Overlays/Side panel',
  component: 'pf-side-panel',
  args: { heading: 'Filters', side: 'right', size: 'xs', backdrop: true },
  argTypes: {
    side: { control: 'inline-radio', options: ['right', 'left'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
  },
  parameters: { actions: { handles: ['pf-close', 'pf-toggle'] } },
  render: (a) => html`<button type="button" data-dialog="story-panel">Open the panel</button>
    <pf-side-panel id="story-panel" heading=${a.heading} side=${a.side} size=${a.size} ?backdrop=${a.backdrop}>
      <p>Filters go here.</p>
    </pf-side-panel>`,
};
export default meta;
type Story = StoryObj<PanelArgs>;

export const Default: Story = {};
export const Left: Story = { args: { side: 'left' } };
export const Modeless: Story = { args: { backdrop: false } };
