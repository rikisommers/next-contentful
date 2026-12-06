/**
 * A sample answer as A2UI messages, built from real case studies, for the development
 * preview at /a2ui. It covers every component, a data binding and a late update, the
 * way a streamed answer arrives.
 * @module lib/a2ui/sample
 */
import type { ArticleSummary } from '../blocks/types';
import { catalogId as defaultCatalogId } from './catalog';
import type { A2uiMessage } from './surface';

export function sampleMessages(articles: ArticleSummary[], id: string = defaultCatalogId()): A2uiMessage[] {
  const picked = articles.slice(0, 3);
  const withImage = articles.find((a) => a.img?.url && /ctfassets\.net/.test(a.img.url) && !a.img.contentType?.startsWith('video/'));
  const first = picked[0];
  const surfaceId = 'sample-answer';
  return [
    {
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: id,
        dataModel: { question: 'What kind of work is on this site?' },
        components: [
          {
            id: 'root',
            component: 'Page',
            children: ['hero', 'intro', 'header', 'text', 'work', 'image', 'results', 'quote', 'code', 'unknown'],
          },
          {
            id: 'hero',
            component: 'Hero',
            eyebrow: { '@path': '/question' },
            title: 'A sample __answer__',
            content: 'Every block below came from A2UI messages and renders with the same components as the pages.',
          },
        ],
      },
    },
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          {
            id: 'intro',
            component: 'Intro',
            client: first?.client ?? 'Sample client',
            role: 'Sample role',
            duration: 'Sample duration',
            overview: first?.subtitle ?? 'An overview of the problem, the goal and the result.',
          },
          { id: 'header', component: 'SectionHeader', eyebrow: 'Work', statement: 'Case studies that answer the question' },
          {
            id: 'text',
            component: 'Article',
            markdown: 'Answers are written in **Markdown** and link to the work, such as [the topics page](/tags).\n\n- Lists work\n- So do *italics* and `code`',
          },
          { id: 'work', component: 'CaseStudies', slugs: [...picked.map((a) => a.slug ?? ''), 'not-a-real-slug'], display: 'grid' },
          ...(withImage?.img
            ? [{ id: 'image', component: 'Image', image: { url: withImage.img.url, alt: withImage.img.description ?? withImage.title ?? '' }, caption: withImage.title }]
            : []),
          {
            id: 'results',
            component: 'List',
            variant: 'results',
            title: 'Results',
            items: [
              { title: 'A result', content: 'Results come from the case study, never invented.' },
              { title: 'Another result', content: 'Each with its timeframe.' },
            ],
          },
          { id: 'quote', component: 'Quote', text: 'A quotation taken from the content.', author: 'Someone quoted', role: 'Their role' },
          { id: 'code', component: 'Code', language: 'json', code: '{ "id": "root", "component": "Page", "children": ["hero"] }', title: 'The root component' },
          { id: 'unknown', component: 'Carousel', items: [] },
        ],
      },
    },
    { version: '1.0', updateDataModel: { surfaceId, path: '/question', value: 'What kind of work is on this site? (updated)' } },
  ];
}
