import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-radio';

interface RadioArgs { label: string; hintText: string; checked: boolean; disabled: boolean; readonly: boolean }

/** A single radio, for its states; it belongs in a `pf-radio-group`. */
const meta: Meta<RadioArgs> = {
  title: 'Form Controls/Radio',
  component: 'pf-radio',
  args: { label: 'Team', hintText: 'Up to 10 people', checked: false, disabled: false, readonly: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-radio value="team" label=${a.label} hint-text=${a.hintText || nothing} ?checked=${a.checked}
    ?disabled=${a.disabled} ?readonly=${a.readonly}></pf-radio>`,
};
export default meta;
type Story = StoryObj<RadioArgs>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Disabled: Story = { args: { disabled: true } };
export const ReadOnly: Story = { args: { readonly: true, checked: true } };
