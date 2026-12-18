import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-empty-state';
import '../components/pf-button';

type EmptyType = 'none' | 'chart-no-data' | 'no-data' | 'no-results' | 'no-access';
interface EmptyArgs { heading: string; content: string; type: EmptyType; size: 'xs' | 'sm' | 'md' | 'lg'; loading: boolean }

const meta: Meta<EmptyArgs> = {
  title: 'Feedback/Empty state',
  component: 'pf-empty-state',
  args: { heading: 'No projects yet', content: 'Projects you create show here.', type: 'no-data', size: 'md', loading: false },
  argTypes: {
    type: { control: 'select', options: ['none', 'chart-no-data', 'no-data', 'no-results', 'no-access'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
  },
  render: (a) => html`<pf-empty-state heading=${a.heading || nothing} content=${a.content || nothing} type=${a.type} size=${a.size} ?loading=${a.loading}>
    <pf-button variant="primary">New project</pf-button>
  </pf-empty-state>`,
};
export default meta;
type Story = StoryObj<EmptyArgs>;

export const Default: Story = {};

/** One per cause: nothing yet, nothing matched, no access. */
export const Types: Story = {
  render: () => html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(3,minmax(0,1fr))">
  <pf-empty-state size="sm" type="no-data" heading="No projects yet" content="Projects you create show here."></pf-empty-state>
  <pf-empty-state size="sm" type="no-results" heading="No matches" content="Try fewer filters."><pf-button size="sm">Clear filters</pf-button></pf-empty-state>
  <pf-empty-state size="sm" type="no-access" heading="Not shared with you" content="Ask the owner for access."></pf-empty-state>
</div>`,
};

/** Behind an empty chart. */
export const ChartNoData: Story = {
  render: () => html`<pf-empty-state type="chart-no-data" size="sm" heading="No data for this period" content="Pick a longer range."></pf-empty-state>`,
};

export const Loading: Story = {
  render: () => html`<pf-empty-state loading size="sm" heading="Loading projects"></pf-empty-state>`,
};

/** `xs`: a row, for inside a card or a panel. */
export const Compact: Story = {
  render: () => html`<pf-empty-state size="xs" type="no-results" heading="No matches" content="Nothing in this folder matches."></pf-empty-state>`,
};
