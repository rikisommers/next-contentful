import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-src-dest';

interface SrcDestArgs { srcTitle: string; srcText: string; srcSubtitle: string; destTitle: string; destText: string; destSubtitle: string; align: 'left' | 'center'; oneWay: boolean }

const meta: Meta<SrcDestArgs> = {
  title: 'Utilities/Source and destination',
  component: 'pf-src-dest',
  args: { srcTitle: '', srcText: '10.0.0.12', srcSubtitle: 'Office LAN', destTitle: '', destText: '203.0.113.8', destSubtitle: 'Data centre', align: 'left', oneWay: false },
  argTypes: { align: { control: 'inline-radio', options: ['left', 'center'] } },
  render: (a) => html`<pf-src-dest src-title=${a.srcTitle || nothing} src-text=${a.srcText || nothing} src-subtitle=${a.srcSubtitle || nothing}
    dest-title=${a.destTitle || nothing} dest-text=${a.destText || nothing} dest-subtitle=${a.destSubtitle || nothing} align=${a.align} ?one-way=${a.oneWay}></pf-src-dest>`,
};
export default meta;
type Story = StoryObj<SrcDestArgs>;

export const Default: Story = {};
export const WithTitles: Story = { args: { srcTitle: 'From', destTitle: 'To', align: 'center' } };
export const OneWay: Story = { args: { oneWay: true, srcText: 'Draft', srcSubtitle: 'Staging', destText: 'Published', destSubtitle: 'Live site' } };
