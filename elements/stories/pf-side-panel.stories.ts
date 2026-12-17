import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-dialog';

interface PanelArgs { heading: string; side: 'right' | 'left'; size: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; backdrop: boolean; lightDismiss: boolean; noScroll: boolean }

const meta: Meta<PanelArgs> = {
  title: 'Overlays/Side panel',
  component: 'pf-side-panel',
  args: { heading: 'Filters', side: 'right', size: 'xs', backdrop: true, lightDismiss: false, noScroll: false },
  argTypes: {
    side: { control: 'inline-radio', options: ['right', 'left'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
  },
  parameters: { actions: { handles: ['pf-close', 'pf-toggle'] } },
  render: (a) => html`<button type="button" data-dialog="story-panel">Open the panel</button>
    <pf-side-panel id="story-panel" heading=${a.heading} side=${a.side} size=${a.size} ?backdrop=${a.backdrop} ?light-dismiss=${a.lightDismiss} ?no-scroll=${a.noScroll}>
      <p>Filters go here.</p>
      <div slot="footer"><button type="button" data-close>Apply</button></div>
    </pf-side-panel>`,
};
export default meta;
type Story = StoryObj<PanelArgs>;

export const Default: Story = {};
export const Left: Story = { args: { side: 'left' } };
export const Modeless: Story = { args: { backdrop: false } };
export const LightDismiss: Story = { args: { backdrop: false, lightDismiss: true } };
export const Contained: Story = {
  render: () => html`<div style="position:relative;height:360px;overflow:hidden;border:1px dashed var(--surface3,#ccc)">
    <button type="button" data-dialog="story-contained-panel">Open inside this box</button>
    <pf-side-panel id="story-contained-panel" heading="Contained" contained><p>Confined to the box.</p></pf-side-panel>
  </div>`,
};
