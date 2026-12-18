import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-title-subtitle';

interface Args { text: string; subtitle: string; width: number }

const meta: Meta<Args> = {
  title: 'Utilities/Title and subtitle',
  component: 'pf-title-subtitle',
  args: { text: 'Office access point 4', subtitle: 'Floor 2, east wing', width: 240 },
  argTypes: { width: { control: { type: 'range', min: 80, max: 480, step: 10 } } },
  render: (a) => html`<div style="width:${a.width}px"><pf-title-subtitle text=${a.text || nothing} subtitle=${a.subtitle || nothing}></pf-title-subtitle></div>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const Cut: Story = { args: { width: 120 } };
/** Content instead of attributes: in the server HTML, and what a table sorts and filters by. */
export const AsContent: Story = {
  render: () => html`<pf-title-subtitle>Atlas<span slot="subtitle"> Project</span></pf-title-subtitle>`,
};
/** `datetime`: the time over the date. */
export const Moment: Story = {
  render: () => html`<pf-title-subtitle datetime="2026-03-04T05:06:07"></pf-title-subtitle>`,
};
