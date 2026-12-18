import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-stepper';

interface StepperArgs { label: string; linear: boolean; controls: boolean; orientation: 'horizontal' | 'vertical' }

const meta: Meta<StepperArgs> = {
  title: 'Navigation/Stepper',
  component: 'pf-stepper',
  args: { label: 'Checkout', linear: true, controls: true, orientation: 'horizontal' },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  parameters: { actions: { handles: ['pf-change', 'pf-finish'] } },
  render: (a) => html`<pf-stepper label=${a.label} ?linear=${a.linear} ?controls=${a.controls} orientation=${a.orientation} finish-label="Place order">
    <pf-step value="cart" label="Cart" description="2 items" active><p>Two items, ready to check out.</p></pf-step>
    <pf-step value="details" label="Details" description="Name and address"><p>Your details.</p></pf-step>
    <pf-step value="extras" label="Extras" optional><p>Gift wrap.</p></pf-step>
    <pf-step value="pay" label="Payment"><p>Choose how to pay.</p></pf-step>
  </pf-stepper>`,
};
export default meta;
type Story = StoryObj<StepperArgs>;

export const Default: Story = {};
export const Vertical: Story = { args: { orientation: 'vertical' } };
export const NonLinear: Story = { args: { linear: false } };
export const States: Story = {
  render: () => html`<pf-stepper label="Onboarding">
    <pf-step label="Account" complete><p>Signed in.</p></pf-step>
    <pf-step label="Profile" invalid><p>The profile has errors.</p></pf-step>
    <pf-step label="Invite" active><p>Invite people.</p></pf-step>
    <pf-step label="Import" skipped><p>Skipped.</p></pf-step>
    <pf-step label="Verify" success><p>Verified.</p></pf-step>
    <pf-step label="Billing" disabled><p>Coming soon.</p></pf-step>
  </pf-stepper>`,
};
export const FromData: Story = {
  render: () => html`<pf-stepper label="Setup" controls .items=${[
    { label: 'Account', success: true },
    { label: 'Network', description: 'Wi-Fi or cable' },
    { label: 'Devices', optional: true },
    { label: 'Done' },
  ]}></pf-stepper>`,
};
export const NextDisabled: Story = {
  render: () => html`<pf-stepper label="Form" controls next-disabled>
    <pf-step label="Name" active><label>Name <input @input=${(e: Event) => {
      const input = e.target as HTMLInputElement;
      (input.closest('pf-stepper') as HTMLElement & { nextDisabled: boolean }).nextDisabled = !input.value;
    }} /></label></pf-step>
    <pf-step label="Confirm"><p>Thanks.</p></pf-step>
  </pf-stepper>`,
};
export const Readonly: Story = {
  render: () => html`<div style="display:grid;gap:2rem">
    <pf-stepper label="Checkout" readonly value="details">
      <pf-step value="cart" label="Cart" complete></pf-step>
      <pf-step value="details" label="Details"></pf-step>
      <pf-step value="payment" label="Payment"></pf-step>
    </pf-stepper>
    <pf-stepper label="Onboarding" readonly orientation="vertical" value="invite">
      <pf-step value="account" label="Account" complete></pf-step>
      <pf-step value="profile" label="Profile" complete></pf-step>
      <pf-step value="invite" label="Invite"></pf-step>
    </pf-stepper>
  </div>`,
};
