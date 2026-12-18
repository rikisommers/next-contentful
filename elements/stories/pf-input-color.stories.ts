import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-input-color';

interface ColorArgs { label: string; value: string; contrastAgainst: string; contrastLabel: string; hintText: string; disabled: boolean; readonly: boolean }

const meta: Meta<ColorArgs> = {
  title: 'Form Controls/Input color',
  component: 'pf-input-color',
  args: { label: 'Accent', value: '#3b82f6', contrastAgainst: '', contrastLabel: '', hintText: '', disabled: false, readonly: false },
  argTypes: { value: { control: 'color' }, contrastAgainst: { control: 'color' } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-input-color style="max-width: 20rem" label=${a.label} value=${a.value}
    contrast-against=${a.contrastAgainst || nothing} contrast-label=${a.contrastLabel || nothing} hint-text=${a.hintText || nothing}
    ?disabled=${a.disabled} ?readonly=${a.readonly}></pf-input-color>`,
};
export default meta;
type Story = StoryObj<ColorArgs>;

export const Default: Story = {};

/** With `contrast-against`, a badge grades the pair against WCAG AA. */
export const Contrast: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:20rem">
  <pf-input-color label="Text" value="#1f2937" contrast-against="#ffffff" contrast-label="text on background"></pf-input-color>
  <pf-input-color label="Muted text" value="#949494" contrast-against="#ffffff" contrast-label="muted text on background"></pf-input-color>
  <pf-input-color label="Faint text" value="#d4d4d8" contrast-against="#ffffff" contrast-label="faint text on background"></pf-input-color>
</div>`,
};

export const States: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:20rem">
  <pf-input-color label="With a hint" value="#16a34a" hint-text="Used for success states."></pf-input-color>
  <pf-input-color label="Read-only" value="#7c3aed" readonly></pf-input-color>
  <pf-input-color label="Disabled" value="#64748b" disabled></pf-input-color>
  <pf-input-color label="Invalid" value="#dc2626" invalid error-text="Pick a darker colour."></pf-input-color>
</div>`,
};
