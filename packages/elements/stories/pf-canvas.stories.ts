import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../src/pf-canvas';
import '../src/pf-card';
import '../src/pf-trend';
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
/** Any of the library's components can be a tile: the canvas adds no look of its own. */
export const MixedTiles: Story = {
  render: () => html`<pf-canvas layout="grid" heading="A report">
    <pf-card card-title="A card" title-size="h3"><p style="margin:0">Cards for articles and sections.</p></pf-card>
    <pf-trend label="Visitors" value="1,284" delta="12" delta-direction="up-is-good" .data=${[3, 5, 4, 6, 8, 7, 9]}></pf-trend>
    <pf-card data-span="full" card-title="Spans the row" title-size="h3" variant="outline"><p style="margin:0"><code>data-span="full"</code> on any tile.</p></pf-card>
  </pf-canvas>`,
};
