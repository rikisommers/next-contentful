import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-breadcrumb.css`, loaded by the preview). */
const meta: Meta = { title: 'Navigation/Breadcrumb' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<nav class="pf-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="#home">Home</a></li><li><a href="#work">Work</a></li><li><a href="#project" aria-current="page">This project</a></li></ol></nav>`,
};
export const PrefixesAndSeparator: Story = {
  render: () => html`<nav class="pf-breadcrumb" aria-label="Breadcrumb" style="--pf-breadcrumb-separator:'›'"><ol>
    <li><a href="#org"><span class="pf-breadcrumb__prefix">Org</span>Acme</a></li>
    <li><a href="#site"><span class="pf-breadcrumb__prefix">Site</span>Office</a></li>
    <li><a href="#ap" aria-current="page"><span class="pf-breadcrumb__prefix">AP</span>Floor 2</a></li>
  </ol></nav>`,
};
