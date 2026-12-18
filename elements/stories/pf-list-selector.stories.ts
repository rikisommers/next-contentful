import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-list-selector';

interface ListArgs { label: string; availableLabel: string; chosenLabel: string; searchable: boolean; reorder: boolean; max: number; disabled: boolean; required: boolean }

const people = html`
  <optgroup label="Design">
    <option value="ana" selected>Ana Silva</option>
    <option value="ben">Ben Okafor</option>
    <option value="cai">Cai Jones</option>
  </optgroup>
  <optgroup label="Engineering">
    <option value="dev">Devi Rao</option>
    <option value="eli">Eli Brooks</option>
    <option value="fin" disabled>Finn Moore (away)</option>
    <option value="kai" selected>Kai Tanaka</option>
  </optgroup>`;

const meta: Meta<ListArgs> = {
  title: 'Form Controls/List selector',
  component: 'pf-list-selector',
  args: { label: 'Project team', availableLabel: 'People', chosenLabel: 'On the team', searchable: false, reorder: false, max: 0, disabled: false, required: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-list-selector label=${a.label} available-label=${a.availableLabel} chosen-label=${a.chosenLabel}
    ?searchable=${a.searchable} ?reorder=${a.reorder} max=${a.max || nothing} ?disabled=${a.disabled} ?required=${a.required} name="team">${people}</pf-list-selector>`,
};
export default meta;
type Story = StoryObj<ListArgs>;

export const Default: Story = {};
export const Searchable: Story = { args: { searchable: true } };
export const Reorder: Story = { args: { reorder: true } };
export const Max: Story = { args: { max: 3 } };
export const Disabled: Story = { args: { disabled: true } };
