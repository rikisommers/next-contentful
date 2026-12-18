import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-stepper.css`, loaded by the preview). */
const meta: Meta = { title: 'Navigation/Stepper list' };
export default meta;
type Story = StoryObj;

export const Across: Story = {
  render: () => html`<ol class="pf-stepper" aria-label="Checkout"><li class="pf-stepper__step pf-stepper__step--done">Cart <span class="pf-visually-hidden">(done)</span></li><li class="pf-stepper__step" aria-current="step">Details</li><li class="pf-stepper__step">Payment</li></ol>`,
};

export const Vertical: Story = {
  render: () => html`<ol class="pf-stepper pf-stepper--vertical" aria-label="Onboarding"><li class="pf-stepper__step pf-stepper__step--done">Account <span class="pf-visually-hidden">(done)</span></li><li class="pf-stepper__step" aria-current="step">Invite</li><li class="pf-stepper__step">Billing</li></ol>`,
};
