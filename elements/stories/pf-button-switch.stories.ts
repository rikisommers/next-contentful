import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-button-group';

interface SwitchArgs { label: string; checked: boolean; disabled: boolean; onLabel: string; offLabel: string; hintText: string }

const meta: Meta<SwitchArgs> = {
  title: 'Form Controls/Button switch',
  component: 'pf-button-switch',
  args: { label: 'Notifications', checked: false, disabled: false, onLabel: 'On', offLabel: 'Off', hintText: '' },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-button-switch label=${a.label} ?checked=${a.checked} ?disabled=${a.disabled}
    on-label=${a.onLabel} off-label=${a.offLabel} hint-text=${a.hintText || nothing}></pf-button-switch>`,
};
export default meta;
type Story = StoryObj<SwitchArgs>;

export const Default: Story = {};
export const On: Story = { args: { checked: true } };
export const OwnLabels: Story = { args: { label: 'Captions', offLabel: 'Hide', onLabel: 'Show', hintText: 'Shown under the video' } };
export const Disabled: Story = { args: { disabled: true } };
