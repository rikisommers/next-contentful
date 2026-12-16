import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-dialog';

interface DialogArgs { heading: string; subheading: string; size: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; alert: boolean; modeless: boolean; persistent: boolean; hideClose: boolean }

const meta: Meta<DialogArgs> = {
  title: 'Overlays/Dialog',
  component: 'pf-dialog',
  args: { heading: 'Save theme', subheading: 'Saved as a draft', size: 'sm', alert: false, modeless: false, persistent: false, hideClose: false },
  argTypes: { size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] } },
  parameters: { actions: { handles: ['pf-close', 'pf-toggle'] } },
  render: (a) => html`<button type="button" data-dialog="story-dialog">Open the dialog</button>
    <pf-dialog id="story-dialog" heading=${a.heading} subheading=${a.subheading || nothing} size=${a.size}
      ?alert=${a.alert} ?modeless=${a.modeless} ?persistent=${a.persistent} ?hide-close=${a.hideClose}>
      <label class="pf-field"><span>Name</span><input class="pf-field__control" /></label>
      <div slot="footer" style="display:flex;gap:.5rem;justify-content:flex-end"><button type="button" data-close>Cancel</button><button type="button" data-close>Save</button></div>
    </pf-dialog>`,
};
export default meta;
type Story = StoryObj<DialogArgs>;

export const Default: Story = {};
export const Alert: Story = { args: { heading: 'Delete theme?', subheading: "This can't be undone.", alert: true } };
export const Persistent: Story = { args: { persistent: true } };
export const Modeless: Story = { args: { modeless: true } };
export const Large: Story = { args: { size: 'lg' } };
