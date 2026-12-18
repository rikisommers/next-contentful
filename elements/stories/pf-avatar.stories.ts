import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-avatar';

interface AvatarArgs { src: string; alt: string; initials: string; size: 'sm' | 'md' | 'lg'; variant: 'primary' | 'secondary' | 'muted'; shape: 'round' | 'square' }
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#8fb3d9"/><circle cx="40" cy="32" r="14" fill="#f4e1c6"/><rect x="16" y="52" width="48" height="40" rx="20" fill="#3d5a80"/></svg>')}`;

const meta: Meta<AvatarArgs> = {
  title: 'Decoration/Avatar',
  component: 'pf-avatar',
  args: { src: '', alt: 'Ana Lima', initials: 'AL', size: 'md', variant: 'secondary', shape: 'round' },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'muted'] },
    shape: { control: 'inline-radio', options: ['round', 'square'] },
  },
  render: (a) => html`<pf-avatar src=${a.src || nothing} alt=${a.alt || nothing} initials=${a.initials} size=${a.size} variant=${a.variant} shape=${a.shape}></pf-avatar>`,
};
export default meta;
type Story = StoryObj<AvatarArgs>;

export const Default: Story = {};
export const Picture: Story = { args: { src: PICTURE } };
export const SizesAndVariants: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
    <pf-avatar size="sm" initials="AL"></pf-avatar><pf-avatar initials="BO"></pf-avatar><pf-avatar size="lg" initials="CJ"></pf-avatar>
    <pf-avatar initials="PR" variant="primary"></pf-avatar><pf-avatar initials="MU" variant="muted"></pf-avatar><pf-avatar initials="SQ" shape="square"></pf-avatar>
    <pf-avatar src="/missing.jpg" initials="FB" alt="Fallback"></pf-avatar>
  </div>`,
};
export const Group: Story = {
  render: () => html`<div class="pf-avatar-group"><pf-avatar src=${PICTURE}></pf-avatar><pf-avatar initials="BO" variant="primary"></pf-avatar><pf-avatar initials="CJ" variant="muted"></pf-avatar></div>`,
};

/** The CSS classes (`pf-avatar.css`). */
export const CssClasses: Story = {
  render: () => html`<div style="display:flex;gap:.75rem;align-items:center">
  <span class="pf-avatar pf-avatar--sm" role="img" aria-label="Ana Lima">AL</span>
  <span class="pf-avatar" role="img" aria-label="Ben Okafor">BO</span>
  <span class="pf-avatar pf-avatar--lg" role="img" aria-label="Cai Jones">CJ</span>
  <span class="pf-avatar pf-avatar--square" role="img" aria-label="Studio">ST</span>
</div>`,
};

export const CssGroup: Story = {
  render: () => html`<div class="pf-avatar-group"><span class="pf-avatar" role="img" aria-label="Ana Lima">AL</span><span class="pf-avatar" role="img" aria-label="Ben Okafor">BO</span><span class="pf-avatar" role="img" aria-label="Cai Jones">CJ</span></div>`,
};
export const Colours: Story = {
  render: () => html`<span class="pf-avatar">RS</span> <span class="pf-avatar pf-avatar--secondary">AB</span> <span class="pf-avatar pf-avatar--muted">CD</span>`,
};
