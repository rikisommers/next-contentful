import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-button-group';

interface GroupArgs { label: string; multiple: boolean; disabled: boolean; hintText: string; infoText: string; invalid: boolean; errorText: string }

const meta: Meta<GroupArgs> = {
  title: 'Form Controls/Button group',
  component: 'pf-button-group',
  args: { label: 'View', multiple: false, disabled: false, hintText: '', infoText: '', invalid: false, errorText: 'Choose a view' },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-button-group label=${a.label} ?multiple=${a.multiple} ?disabled=${a.disabled}
    hint-text=${a.hintText || nothing} info-text=${a.infoText || nothing} ?invalid=${a.invalid} error-text=${a.errorText || nothing}>
    <option value="list">List</option><option value="grid" selected>Grid</option><option value="map" disabled>Map</option><option value="table">Table</option>
  </pf-button-group>`,
};
export default meta;
type Story = StoryObj<GroupArgs>;

const icon = (slot: string, d: string) => html`<svg slot=${slot} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d=${d}/></svg>`;

export const Default: Story = {};
export const Multiple: Story = {
  render: () => html`<pf-button-group label="Style" multiple>
    <option value="b" selected>Bold</option><option value="i">Italic</option><option value="u">Underline</option>
  </pf-button-group>`,
};
export const IconsOnly: Story = {
  render: () => html`<pf-button-group label="Align">
    ${icon('icon-left', 'M2 4h12M2 8h8M2 12h10')}${icon('icon-center', 'M2 4h12M4 8h8M3 12h10')}${icon('icon-right', 'M2 4h12M6 8h8M4 12h10')}
    <option value="left" label="Align left" selected></option><option value="center" label="Align centre"></option><option value="right" label="Align right"></option>
  </pf-button-group>`,
};
export const WithHelp: Story = { args: { hintText: 'How results are laid out', infoText: 'Saved for next time' } };
export const Invalid: Story = { args: { invalid: true } };
export const Disabled: Story = { args: { disabled: true } };
