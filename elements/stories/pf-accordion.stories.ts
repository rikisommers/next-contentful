import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-accordion.css`, loaded by the preview). */
const meta: Meta = { title: 'Layout/Accordion' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<div class="pf-accordion">
  <details class="pf-accordion__item" name="faq" open><summary class="pf-accordion__trigger">What is this?</summary><div class="pf-accordion__content">A component library.</div></details>
  <details class="pf-accordion__item" name="faq"><summary class="pf-accordion__trigger">Does it need JavaScript?</summary><div class="pf-accordion__content">Not this one: it is native details and summary.</div></details>
  <details class="pf-accordion__item" name="faq"><summary class="pf-accordion__trigger">Can several be open?</summary><div class="pf-accordion__content">Not with a shared name.</div></details>
</div>`,
};
