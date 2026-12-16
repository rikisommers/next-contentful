import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-section-nav';

interface SectionNavArgs { side: 'right' | 'left'; label: string; offset: number; open: boolean; sections: number }

const NAMES = ['Overview', 'Discovery', 'Research', 'Design', 'Prototyping', 'Testing', 'Results', 'Next steps'];

const meta: Meta<SectionNavArgs> = {
  title: 'Navigation/Section nav',
  component: 'pf-section-nav',
  args: { side: 'right', label: 'Sections', offset: 0.35, open: false, sections: 6 },
  argTypes: {
    side: { control: 'inline-radio', options: ['right', 'left'] },
    offset: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    sections: { control: { type: 'range', min: 2, max: NAMES.length, step: 1 } },
  },
  parameters: { layout: 'fullscreen', actions: { handles: ['pf-change'] } },
  // The page scrolls; the rail is fixed to the chosen edge and marks the section passing the offset line.
  render: (a) => {
    const names = NAMES.slice(0, a.sections);
    const id = (name: string) => name.toLowerCase().replace(/\s+/g, '-');
    return html`
      <pf-section-nav side=${a.side} label=${a.label} offset=${a.offset} ?open=${a.open}
        style="position:fixed;top:50%;transform:translateY(-50%);${a.side === 'left' ? 'left' : 'right'}:1rem;z-index:1">
        ${names.map((name) => html`<a href="#${id(name)}">${name}</a>`)}
      </pf-section-nav>
      <main style="max-width:40rem;margin:0 auto;padding:4rem 2rem">
        ${names.map((name) => html`<section id=${id(name)} style="min-height:80vh;scroll-margin-top:2rem">
          <h2>${name}</h2>
          <p>Scroll the page: the marker for this section lights up once its heading passes the offset line.</p>
        </section>`)}
      </main>`;
  },
};
export default meta;
type Story = StoryObj<SectionNavArgs>;

export const Default: Story = {};
export const Left: Story = { args: { side: 'left' } };
export const Open: Story = { args: { open: true } };
export const FewSections: Story = { args: { sections: 2 } };
