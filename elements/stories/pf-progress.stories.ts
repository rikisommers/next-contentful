import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

/** CSS only: classes on native elements (`elements/components/pf-progress.css`, loaded by the preview). */
const meta: Meta = { title: 'Data Visualization/Progress' };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
  <label class="pf-field pf-field--stack"><span>Uploading</span><progress class="pf-progress" value="40" max="100">40%</progress></label>
  <label class="pf-field pf-field--stack"><span>Large</span><progress class="pf-progress pf-progress--lg" value="70" max="100">70%</progress></label>
  <label class="pf-field pf-field--stack"><span>Done</span><progress class="pf-progress pf-progress--success" value="100" max="100">100%</progress></label>
  <label class="pf-field pf-field--stack"><span>Warning</span><progress class="pf-progress pf-progress--warning" value="85" max="100">85%</progress></label>
  <label class="pf-field pf-field--stack"><span>Error</span><progress class="pf-progress pf-progress--error" value="30" max="100">30%</progress></label>
  <label class="pf-field pf-field--stack"><span>Unknown amount</span><progress class="pf-progress"></progress></label>
</div>`,
};
export const StatesAndSteps: Story = {
  render: () => html`<div style="display:grid;gap:1rem;max-width:24rem">
    ${['info', 'success', 'warning', 'error', 'unreachable'].map((t) => html`<label class="pf-field pf-field--stack"><span>${t}</span><progress class="pf-progress pf-progress--${t}" value="60" max="100"></progress></label>`)}
    <label class="pf-field pf-field--stack"><span>Indeterminate</span><progress class="pf-progress"></progress></label>
    <label class="pf-field pf-field--stack"><span>Step 2 of 5</span><progress class="pf-progress pf-progress--steps pf-progress--lg" value="2" max="5" style="--steps:5"></progress></label>
  </div>`,
};
