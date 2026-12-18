import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-description-list';

interface ListArgs { layout: 'rows' | 'stacked' | 'grid' }

const meta: Meta<ListArgs> = {
  title: 'Layout/Description list',
  component: 'pf-description-list',
  args: { layout: 'rows' },
  argTypes: { layout: { control: 'inline-radio', options: ['rows', 'stacked', 'grid'] } },
  render: (a) => html`<pf-description-list layout=${a.layout} label="Project" style="max-width:36rem">
    <pf-description-item term="Client">A studio</pf-description-item>
    <pf-description-item term="Role">Design and front end</pf-description-item>
    <pf-description-item term="Stack">Next.js, Lit, Contentful</pf-description-item>
    <pf-description-item><a slot="term" href="#links">Links</a>The case study and the repository</pf-description-item>
  </pf-description-list>`,
};
export default meta;
type Story = StoryObj<ListArgs>;

export const Rows: Story = {};
export const Stacked: Story = { args: { layout: 'stacked' } };
export const Grid: Story = { args: { layout: 'grid' } };
