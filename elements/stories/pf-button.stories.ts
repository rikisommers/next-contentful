import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-button';

interface ButtonArgs {
  label: string;
  mode: 'button' | 'link';
  variant: 'default' | 'primary' | 'secondary' | 'destructive' | 'transparent';
  appearance: 'solid' | 'outline' | 'text';
  inProgress: boolean;
  size: 'sm' | 'md' | 'lg';
  effect: '' | 'wipe';
  disabled: boolean;
  href: string;
}

const icon = html`<svg slot="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 2v9m-4-4 4 4 4-4M3 14h10"/></svg>`;

const meta: Meta<ButtonArgs> = {
  title: 'Actions/Button',
  component: 'pf-button',
  args: { label: 'Download', mode: 'button', variant: 'default', appearance: 'solid', inProgress: false, size: 'md', effect: '', disabled: false, href: '#' },
  argTypes: {
    mode: { control: 'inline-radio', options: ['button', 'link'] },
    variant: { control: 'inline-radio', options: ['default', 'primary', 'secondary', 'destructive', 'transparent'] },
    appearance: { control: 'inline-radio', options: ['solid', 'outline', 'text'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    effect: { control: 'inline-radio', options: ['', 'wipe'] },
  },
  parameters: { actions: { handles: ['click', 'pf-navigate'] } },
  render: (a) => html`<pf-button mode=${a.mode} variant=${a.variant} appearance=${a.appearance} ?in-progress=${a.inProgress} size=${a.size} effect=${a.effect || nothing}
    ?disabled=${a.disabled} href=${a.mode === 'link' ? a.href : nothing}>${a.label}</pf-button>`,
};
export default meta;
type Story = StoryObj<ButtonArgs>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Transparent: Story = { args: { variant: 'transparent' } };
export const Wipe: Story = { args: { variant: 'primary', effect: 'wipe' } };
export const Link: Story = { args: { mode: 'link', label: 'Get in touch', variant: 'primary' } };
export const Disabled: Story = { args: { disabled: true } };
export const Sizes: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
    <pf-button size="sm">Small</pf-button><pf-button size="md">Medium</pf-button><pf-button size="lg">Large</pf-button></div>`,
};
export const WithIcons: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
    <pf-button variant="secondary">${icon}Download</pf-button>
    <pf-button label="Download">${icon}</pf-button></div>`,
};
export const Destructive: Story = { args: { variant: 'destructive', label: 'Delete' } };
export const Appearances: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(3,max-content);gap:.75rem">
    ${(['primary', 'secondary', 'destructive'] as const).map((v) => (['solid', 'outline', 'text'] as const).map((a) =>
      html`<pf-button variant=${v} appearance=${a}>${v} ${a}</pf-button>`))}
  </div>`,
};
export const InProgress: Story = { args: { inProgress: true, variant: 'primary', label: 'Saving' } };
export const PressToRun: Story = {
  render: () => html`<pf-button variant="primary" @click=${(e: Event) => {
    const button = e.currentTarget as HTMLElement & { inProgress: boolean };
    button.inProgress = true;
    setTimeout(() => { button.inProgress = false; }, 200);
  }}>Save (holds the spinner 1 s)</pf-button>`,
};
