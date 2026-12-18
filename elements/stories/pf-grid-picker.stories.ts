import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-grid-picker';

interface GridArgs { label: string; cols: number; rows: number; value: string; options: string; disabled: boolean }

const meta: Meta<GridArgs> = {
  title: 'Form Controls/Grid picker',
  component: 'pf-grid-picker',
  args: { label: 'Text position', cols: 6, rows: 6, value: '3-4', options: '', disabled: false },
  parameters: { actions: { handles: ['pf-change'] } },
  render: (a) => html`<pf-grid-picker label=${a.label} cols=${a.cols} rows=${a.rows} value=${a.value}
    options=${a.options || nothing} ?disabled=${a.disabled}></pf-grid-picker>`,
};
export default meta;
type Story = StoryObj<GridArgs>;

export const Default: Story = {};
export const OneRow: Story = { args: { label: 'Alignment', cols: 3, rows: 1, options: '0-0 0-1 0-2', value: '0-1' } };
export const Highlights: Story = {
  render: () => html`<pf-grid-picker label="Hero layout" cols="6" rows="4" value="0-0"
    highlights='[{"name":"Text","color":"#3b82f6","cells":["1-1","1-2"],"detail":"2×1"},{"name":"Image","color":"#f59e0b","cells":["2-3","2-4","3-3","3-4"],"detail":"2×2"}]'></pf-grid-picker>`,
};
export const Disabled: Story = { args: { disabled: true } };
