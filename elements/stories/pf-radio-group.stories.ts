import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-radio-group';

interface GroupArgs {
  label: string; hintText: string; infoText: string; errorText: string; value: string; layout: 'column' | 'row' | 'grid';
  required: boolean; disabled: boolean; readonly: boolean; invalid: boolean;
}

const meta: Meta<GroupArgs> = {
  title: 'Form Controls/Radio group',
  component: 'pf-radio-group',
  args: { label: 'Plan', hintText: '', infoText: '', errorText: 'Choose a plan', value: 'team', layout: 'column', required: false, disabled: false, readonly: false, invalid: false },
  argTypes: { layout: { control: 'inline-radio', options: ['column', 'row', 'grid'] } },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-radio-group label=${a.label} hint-text=${a.hintText || nothing} info-text=${a.infoText || nothing}
    error-text=${a.errorText || nothing} value=${a.value} layout=${a.layout} ?required=${a.required} ?disabled=${a.disabled}
    ?readonly=${a.readonly} ?invalid=${a.invalid}>
    <pf-radio value="solo" label="Solo"></pf-radio>
    <pf-radio value="team" label="Team" hint-text="Up to 10 people"></pf-radio>
    <pf-radio value="legacy" label="Legacy" disabled></pf-radio>
    <pf-radio value="business" label="Business"></pf-radio>
  </pf-radio-group>`,
};
export default meta;
type Story = StoryObj<GroupArgs>;

export const Default: Story = {};
export const WithHelp: Story = { args: { hintText: 'Billed monthly', infoText: 'You can change it later', required: true } };
export const Row: Story = { args: { layout: 'row' } };
export const Grid: Story = { args: { layout: 'grid' } };
export const Invalid: Story = { args: { value: '', required: true, invalid: true } };
export const ReadOnly: Story = { args: { readonly: true } };
export const Disabled: Story = { args: { disabled: true } };
export const FromOptions: Story = {
  render: () => html`<pf-radio-group label="Size" value="m" layout="row" .options=${[
    { value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' },
  ]}></pf-radio-group>`,
};
