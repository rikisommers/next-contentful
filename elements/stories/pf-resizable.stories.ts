import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-resizable';

const meta: Meta<{ direction: 'horizontal' | 'vertical' }> = {
  title: 'Layout/Resizable',
  component: 'pf-resizable',
  args: { direction: 'horizontal' },
  argTypes: { direction: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  parameters: { actions: { handles: ['pf-resize', 'pf-collapse'] } },
  render: (a) => html`<pf-resizable direction=${a.direction} style="height:18rem;border:1px solid var(--surface3)">
    <pf-resizable-panel id="files" default-size="25" min-size="15" max-size="40" collapsible><div style="padding:1rem">Files</div></pf-resizable-panel>
    <pf-resizable-handle label="Resize files" grip></pf-resizable-handle>
    <pf-resizable-panel id="code"><div style="padding:1rem">Editor</div></pf-resizable-panel>
  </pf-resizable>`,
};
export default meta;
export const Horizontal: StoryObj<{ direction: 'horizontal' | 'vertical' }> = {};
export const Vertical: StoryObj<{ direction: 'horizontal' | 'vertical' }> = { args: { direction: 'vertical' } };
