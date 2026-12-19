/**
 * Saved A2UI answers for the chat mock-up (the live chat's step 1b, #172): what the agent would
 * send for each starter question, built from the real case study list so cards link to published
 * work. One answer holds blocks that grounding must leave out (an unknown case study, an image
 * that isn't a Contentful asset, a component from no catalog), to show they are dropped and
 * reported. The text is placeholder copy, not claims about the work. Development only.
 * @module lib/a2ui/fixtures
 */
import type { ArticleSummary } from '../blocks/types';
import { catalogId as defaultCatalogId } from './catalog';
import type { A2uiMessage } from './surface';

export interface ChatFixture {
  question: string;
  /** In the order they'd stream: the surface and its root first, then one block per message. */
  messages: A2uiMessage[];
}

type Component = { id: string; component: string; [key: string]: unknown };

/** One answer as messages: the surface with an empty root, then each block on its own, then the root's children. */
function answer(surfaceId: string, catalogId: string, blocks: Component[]): A2uiMessage[] {
  return [
    { version: '1.0', createSurface: { surfaceId, catalogId, components: [] } },
    ...blocks.map((c, i): A2uiMessage => ({
      version: '1.0',
      // The root grows with each block, so a block shows as soon as it arrives.
      updateComponents: { surfaceId, components: [c, { id: 'root', component: 'Page', children: blocks.slice(0, i + 1).map((b) => b.id) }] },
    })),
  ];
}

/** Case studies whose tags or title match, else the newest ones. */
function pick(articles: ArticleSummary[], pattern: RegExp, count: number): ArticleSummary[] {
  const matched = articles.filter((a) => pattern.test([a.title, a.subtitle, ...(a.tags ?? [])].join(' ')));
  return (matched.length ? matched : articles).slice(0, count);
}

const slugs = (list: ArticleSummary[]) => list.map((a) => a.slug).filter((s): s is string => !!s);

export const FIXTURE_QUESTIONS = ['Show me design systems work', 'What has been built for data-heavy products?', 'Summarise a recent project'] as const;

export function chatFixtures(articles: ArticleSummary[], id: string = defaultCatalogId()): ChatFixture[] {
  const listed = articles.filter((a) => a.slug);
  const design = pick(listed, /design.?system|component|token/i, 3);
  const data = pick(listed, /data|dashboard|analytic|table|chart/i, 3);
  const recent = listed[0];

  return [
    {
      question: FIXTURE_QUESTIONS[0],
      messages: answer('fixture-design', id, [
        {
          id: 'text',
          component: 'Article',
          markdown: 'Placeholder text for the mock-up: a two-sentence answer that names the work below. **The real answer** comes from the agent in step 2.',
        },
        { id: 'work', component: 'CaseStudies', slugs: slugs(design), display: 'grid' },
        {
          id: 'shared',
          component: 'List',
          variant: 'feature',
          title: 'What these have in common',
          items: [
            { title: 'A placeholder point', content: 'Drawn from the case studies in a real answer.' },
            { title: 'Another point', content: 'Each one grounded in published content.' },
          ],
        },
      ]),
    },
    {
      question: FIXTURE_QUESTIONS[1],
      messages: answer('fixture-data', id, [
        { id: 'text', component: 'Article', markdown: 'Placeholder text for the mock-up. This answer also holds three blocks that grounding leaves out.' },
        // Grounding drops the made-up slug and keeps the real ones.
        { id: 'work', component: 'CaseStudies', slugs: [...slugs(data), 'a-case-study-that-does-not-exist'], display: 'grid' },
        // Not a Contentful asset: left out and reported.
        { id: 'picture', component: 'Image', image: { url: 'https://example.com/not-from-contentful.png', alt: 'An outside picture' }, caption: 'Left out' },
        {
          id: 'approach',
          component: 'List',
          variant: 'results',
          title: 'Approach',
          items: [
            { title: 'A placeholder result', content: 'Results come from the case study, never invented.' },
            { title: 'Another result', content: 'With its timeframe.' },
          ],
        },
        // Not in the catalog: left out and reported.
        { id: 'carousel', component: 'Carousel', items: [] },
      ]),
    },
    {
      question: FIXTURE_QUESTIONS[2],
      messages: answer('fixture-recent', id, [
        {
          id: 'summary',
          component: 'Article',
          title: recent?.title ?? 'A recent project',
          markdown: 'Placeholder summary for the mock-up: the problem, what was built and what changed.\n\n- A placeholder outcome\n- Another outcome',
        },
        { id: 'work', component: 'CaseStudies', slugs: slugs(recent ? [recent] : []), display: 'grid' },
        { id: 'quote', component: 'Quote', text: 'A placeholder quotation, taken from the case study in a real answer.', author: 'Someone quoted' },
      ]),
    },
  ];
}
