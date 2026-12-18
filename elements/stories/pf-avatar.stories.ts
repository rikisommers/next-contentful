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
/** `pf-avatar-group` overlaps avatars; with `max`, the rest become a count. */
export const Group: Story = {
  render: () => html`<div style="display:grid;gap:1rem;justify-items:start">
  <pf-avatar-group label="Team"><pf-avatar src=${PICTURE} alt="Ana Lima"></pf-avatar><pf-avatar initials="BO" variant="primary" alt="Ben Okafor"></pf-avatar><pf-avatar initials="CJ" variant="muted" alt="Cai Jones"></pf-avatar></pf-avatar-group>
  <pf-avatar-group label="Reviewers" max="3">${['AL', 'BO', 'CJ', 'DK', 'EM', 'FN'].map((i, n) => html`<pf-avatar size="sm" initials=${i} variant=${n % 2 ? 'primary' : 'secondary'} alt=${`Person ${i}`}></pf-avatar>`)}</pf-avatar-group>
</div>`,
};
