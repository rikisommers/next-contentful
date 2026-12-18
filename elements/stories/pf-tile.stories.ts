import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-tile';

const meta: Meta<{ threshold: number }> = {
  title: 'Layout/Tile',
  component: 'pf-tile',
  args: { threshold: 0.5 },
  parameters: { actions: { handles: ['pf-in-view'] } },
  render: (a) => html`<div style="display:grid;gap:1rem;grid-template-columns:repeat(2,minmax(0,16rem))">
    ${[1, 2, 3, 4].map((n) => html`<pf-tile threshold=${a.threshold}><a href="#tile-${n}" style="display:block;padding:1rem;border:1px solid color-mix(in srgb, currentColor 15%, transparent);border-radius:.5rem;color:inherit;text-decoration:none">
      <div class="pf-tile__zoom" style="aspect-ratio:4/3;background:var(--surface2)"></div>
      <h3 class="pf-tile__enter">Project ${n}</h3></a></pf-tile>`)}
  </div>`,
};
export default meta;
export const Default: StoryObj<{ threshold: number }> = {};
