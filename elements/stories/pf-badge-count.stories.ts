import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-badge-count';
import '../components/pf-table';
import '../components/pf-title-subtitle';

const meta: Meta<{ showZero: boolean; impact: 'low' | 'high' }> = {
  title: 'Data Tables/Badge count',
  component: 'pf-badge-count',
  args: { showZero: false, impact: 'low' },
  argTypes: { impact: { control: 'inline-radio', options: ['low', 'high'] } },
  render: (a) => html`<pf-badge-count label="Devices by health" ?show-zero=${a.showZero} impact=${a.impact}>
    <data value="12" data-type="success">12 healthy</data><data value="0" data-type="warning">0 warning</data><data value="3" data-type="error">3 critical</data><data value="1" data-type="disabled">1 offline</data>
  </pf-badge-count>`,
};
export default meta;
type Story = StoryObj<{ showZero: boolean; impact: 'low' | 'high' }>;

export const Default: Story = {};
export const ShowZero: Story = { args: { showZero: true } };
/** In a table, with a title and subtitle beside it. */
export const InATable: Story = {
  render: () => html`<pf-table><table><caption>Sites</caption>
    <thead><tr><th>Site</th><th>Devices</th></tr></thead>
    <tbody>
      ${[['North', 'Building A', 4, 1, 0], ['South', 'Building B', 9, 0, 2], ['West', 'Warehouse', 2, 3, 1]].map(([name, where, ok, bad, warn]) => html`<tr>
        <td><pf-title-subtitle>${name}<span slot="subtitle"> ${where}</span></pf-title-subtitle></td>
        <td data-value=${ok}><pf-badge-count label="${name} devices"><data value=${ok} data-type="success">${ok} healthy</data><data value=${warn} data-type="warning">${warn} warning</data><data value=${bad} data-type="error">${bad} critical</data></pf-badge-count></td>
      </tr>`)}
    </tbody></table></pf-table>`,
};
