import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../src/pf-canvas';
import { ANSWERS, tileTemplate } from './mock/chat-demo';

interface CanvasArgs { heading: string; layout: 'column' | 'grid'; loading: boolean; placeholders: number; width: number }

const tiles = ANSWERS['What has been built for data-heavy products?'].tiles!;

const meta: Meta<CanvasArgs> = {
  title: 'Layout/Canvas',
  component: 'pf-canvas',
  args: { heading: 'What has been built for data-heavy products?', layout: 'grid', loading: false, placeholders: 2, width: 960 },
  argTypes: {
    layout: { control: 'inline-radio', options: ['column', 'grid'] },
    width: { control: { type: 'range', min: 280, max: 1200, step: 20 }, description: 'The width of the container (not a property): tiles follow it.' },
  },
  render: (a) => html`<div style="width:${a.width}px;max-width:100%">
    <pf-canvas heading=${a.heading} layout=${a.layout} ?loading=${a.loading} placeholders=${a.placeholders}>
      ${tiles.map(tileTemplate)}
    </pf-canvas>
  </div>`,
};
export default meta;
type Story = StoryObj<CanvasArgs>;

/** A grid of tiles; some span two columns or the row. Drag the width control: the grid follows its container. */
export const Grid: Story = {};
/** One column, as in a chat message. */
export const Column: Story = { args: { layout: 'column', width: 420 } };
/** While more tiles are coming: placeholders after the tiles so far. */
export const Loading: Story = {
  render: (a) => html`<div style="width:${a.width}px;max-width:100%">
    <pf-canvas heading=${a.heading} layout="grid" loading placeholders="3">${tiles.slice(0, 2).map(tileTemplate)}</pf-canvas>
  </div>`,
};
/** Nothing yet. */
export const Empty: Story = {
  render: () => html`<pf-canvas heading="Canvas"><p slot="empty">Answers show here.</p></pf-canvas>`,
};
/** A tile on its own: heading, actions, and `flush` content. */
export const Tiles: Story = {
  render: () => html`<pf-canvas layout="grid" label="Tiles">
    <pf-canvas-tile heading="With a heading">Content follows the tile's width (a container named <code>pf-canvas-tile</code>).</pf-canvas-tile>
    <pf-canvas-tile heading="With actions"><button slot="actions" type="button">Open</button>Controls sit beside the heading.</pf-canvas-tile>
    <pf-canvas-tile flush><div style="aspect-ratio:16/9;background:linear-gradient(135deg,#8884,#8881)" role="img" aria-label="Edge to edge"></div></pf-canvas-tile>
  </pf-canvas>`,
};
