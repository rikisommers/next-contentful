import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-token-editor';
import '../components/pf-button';
import '../components/pf-message';
import '../components/pf-input';
import '../components/pf-card';

interface TokenEditorArgs { label: string }

/** A few elements reading the tokens, so edits show beside the editor. */
const sample = html`<div style="display:grid;gap:1rem;align-content:start">
  <pf-message type="info"><span slot="heading">Tokens</span>Edit a value: every element reading it follows.</pf-message>
  <pf-message type="error">An error message, from the feedback tokens.</pf-message>
  <div style="display:flex;gap:.5rem"><pf-button variant="primary">Primary</pf-button><pf-button>Secondary</pf-button></div>
  <pf-input label="Name" value="Atlas"></pf-input>
  <pf-card card-title="A card" content="A card on the surface."></pf-card>
</div>`;

const meta: Meta<TokenEditorArgs> = {
  title: 'Tools/Token editor',
  component: 'pf-token-editor',
  args: { label: 'Design tokens' },
  parameters: { actions: { handles: ['pf-change'] }, layout: 'fullscreen' },
  render: (a) => html`<div style="display:grid;grid-template-columns:minmax(0,1fr) 28rem;gap:1.5rem;height:100vh;padding:1rem;box-sizing:border-box">
    ${sample}
    <pf-token-editor label=${a.label} storage-key="" style="border:1px solid var(--token-border-muted);border-radius:.5rem;min-height:0"></pf-token-editor>
  </div>`,
};
export default meta;
type Story = StoryObj<TokenEditorArgs>;

export const Default: Story = {};
