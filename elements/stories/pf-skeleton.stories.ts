import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-skeleton';

interface SkeletonArgs { shape: 'text' | 'heading' | 'circle' | 'block'; lines: number; width: string; height: string; ratio: string }

const meta: Meta<SkeletonArgs> = {
  title: 'Feedback/Skeleton',
  component: 'pf-skeleton',
  args: { shape: 'text', lines: 3, width: '', height: '', ratio: '' },
  argTypes: { shape: { control: 'inline-radio', options: ['text', 'heading', 'circle', 'block'] } },
  render: (a) => html`<div aria-busy="true" style="max-width:24rem"><pf-skeleton shape=${a.shape} lines=${a.lines} width=${a.width || nothing}
    height=${a.height || nothing} ratio=${a.ratio || nothing}></pf-skeleton></div>`,
};
export default meta;
type Story = StoryObj<SkeletonArgs>;

export const Text: Story = {};
export const Heading: Story = { args: { shape: 'heading' } };
export const Circle: Story = { args: { shape: 'circle' } };
export const Block: Story = { args: { shape: 'block' } };
export const Card: Story = {
  render: () => html`<div aria-busy="true" aria-label="Loading a profile" style="display:flex;gap:1rem;max-width:24rem">
    <pf-skeleton shape="circle"></pf-skeleton>
    <div style="flex:1;display:grid;gap:.75rem"><pf-skeleton shape="heading"></pf-skeleton><pf-skeleton lines="2"></pf-skeleton></div>
  </div>`,
};
