import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-chip.css`, loaded by the preview). */
const meta: Meta = { title: 'Utilities/Chip' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<ul class="pf-chips" aria-label="Skills"><li class="pf-chip">TypeScript</li><li class="pf-chip pf-chip--selected">Lit</li><li class="pf-chip"><a href="#css">CSS</a></li></ul>`,
};
