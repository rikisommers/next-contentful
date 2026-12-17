import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-accordion';

interface AccordionArgs { exclusive: boolean; defaultOpen: boolean }

const meta: Meta<AccordionArgs> = {
  title: 'Layout/Accordion',
  component: 'pf-accordion',
  args: { exclusive: false, defaultOpen: false },
  parameters: { actions: { handles: ['pf-toggle'] } },
  render: (a) => html`<pf-accordion style="max-width: 32rem" ?exclusive=${a.exclusive} ?default-open=${a.defaultOpen}>
    <pf-accordion-item item-id="what" label="What is this?" open>A component library.</pf-accordion-item>
    <pf-accordion-item item-id="script" label="Does it need JavaScript?">The element does; the CSS-only accordion doesn't.</pf-accordion-item>
    <pf-accordion-item item-id="custom"><span slot="accordion-trigger"><strong>Custom</strong> trigger content</span>Anything can go in the trigger slot.</pf-accordion-item>
    <pf-accordion-item item-id="legacy" label="Disabled" disabled>Can't be opened.</pf-accordion-item>
  </pf-accordion>`,
};
export default meta;
type Story = StoryObj<AccordionArgs>;

export const Default: Story = {};
export const Exclusive: Story = { args: { exclusive: true } };
export const DefaultOpen: Story = { args: { defaultOpen: true } };
export const FromItems: Story = {
  render: () => html`<pf-accordion style="max-width: 32rem" .items=${[
    { itemId: 'a', label: 'First', content: 'From data.', open: true },
    { itemId: 'b', label: 'Second', content: 'Also from data.' },
  ]}></pf-accordion>`,
};

/** The CSS-only accordion (`pf-accordion.css`), for markup that must work without script. */
export const CssOnly: Story = {
  render: () => html`<div class="pf-accordion" style="max-width: 32rem">
  <details class="pf-accordion__item" name="faq" open><summary class="pf-accordion__trigger">What is this?</summary><div class="pf-accordion__content">A component library.</div></details>
  <details class="pf-accordion__item" name="faq"><summary class="pf-accordion__trigger">Does it need JavaScript?</summary><div class="pf-accordion__content">Not this one: it is native details and summary.</div></details>
</div>`,
};
