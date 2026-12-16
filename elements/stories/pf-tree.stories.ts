import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tree';

interface TreeArgs { label: string; selection: 'none' | 'single' | 'multiple' }

const files = html`<ul>
  <li data-expanded>Design system
    <ul>
      <li data-selected>Tokens</li>
      <li>Components<ul><li>Button</li><li>Card</li><li data-disabled>Data grid (soon)</li><li>Tree</li></ul></li>
      <li>Patterns<ul><li>Forms</li><li>Empty states</li></ul></li>
    </ul>
  </li>
  <li>Site<ul><li><a href="#home">Home</a></li><li><a href="#articles">Articles</a></li></ul></li>
  <li>Research</li>
</ul>`;

const meta: Meta<TreeArgs> = {
  title: 'Navigation/Tree',
  component: 'pf-tree',
  args: { label: 'Project files', selection: 'single' },
  argTypes: { selection: { control: 'inline-radio', options: ['none', 'single', 'multiple'] } },
  parameters: { actions: { handles: ['pf-change', 'pf-expand'] } },
  render: (a) => html`<div style="max-width:22rem"><pf-tree label=${a.label} selection=${a.selection}>${files}</pf-tree></div>`,
};
export default meta;
type Story = StoryObj<TreeArgs>;

export const Default: Story = {};
export const Checkboxes: Story = { args: { selection: 'multiple' } };
export const Navigation: Story = { args: { selection: 'none' } };
