import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-search';

interface SearchArgs { label: string; hideLabel: boolean; placeholder: string; value: string; delay: number; disabled: boolean }

const meta: Meta<SearchArgs> = {
  title: 'Form Controls/Search',
  component: 'pf-search',
  args: { label: 'Search articles', hideLabel: false, placeholder: 'Search', value: '', delay: 250, disabled: false },
  parameters: { actions: { handles: ['pf-search'] } },
  render: (a) => html`<search><pf-search label=${a.label} ?hide-label=${a.hideLabel} placeholder=${a.placeholder || nothing}
    value=${a.value || nothing} delay=${a.delay} ?disabled=${a.disabled}></pf-search></search>`,
};
export default meta;
type Story = StoryObj<SearchArgs>;

export const Default: Story = {};
export const HiddenLabel: Story = { args: { hideLabel: true } };
export const WithValue: Story = { args: { value: 'design systems' } };
export const Disabled: Story = { args: { disabled: true } };
export const WithHelp: Story = {
  render: () => html`<pf-search label="Find work" hint-text="Names, tags or clients" info-text="Searches published work only"></pf-search>`,
};
