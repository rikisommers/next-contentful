import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/site/pf-answer';
import type { PfAnswer } from '../../elements/site/pf-answer';
import { answerBlocks } from '../../elements/site/pf-page';
import { chatFixtures, FIXTURE_QUESTIONS } from '../../lib/a2ui/fixtures';
import type { Issue } from '../../lib/a2ui/surface';
import type { ArticleSummary } from '../../lib/blocks/types';

const ID = 'https://example.test/a2ui/catalog.json';
const IMG = 'https://images.ctfassets.net/space/asset/hero.png';
const list = [
  { slug: 'design-systems', title: 'Design Systems', client: 'A client', subtitle: 'A library', tags: ['design-system'], img: { url: IMG, contentType: 'image/png' } },
  { slug: 'dashboards', title: 'Dashboards', tags: ['data'] },
  { slug: 'motion', title: 'Motion' },
] as ArticleSummary[];
const articles = Object.fromEntries(list.map((a) => [a.slug as string, a]));

afterEach(() => document.body.replaceChildren());

describe('chat fixtures', () => {
  const fixtures = chatFixtures(list, ID);

  it('has one saved answer per starter question, grounded against the real case studies', () => {
    expect(fixtures.map((f) => f.question)).toEqual([...FIXTURE_QUESTIONS]);
    const { blocks, issues } = answerBlocks(fixtures[0].messages, ID, articles);
    expect(issues).toEqual([]);
    const cards = blocks.find((b) => b.type === 'articles');
    expect(cards && 'articles' in cards ? cards.articles.map((a) => a.slug) : []).toEqual(['design-systems']);
  });

  it('streams: the first message is an empty surface, and each later one adds a block', () => {
    const { messages } = fixtures[0];
    expect(answerBlocks(messages.slice(0, 1), ID, articles).blocks).toHaveLength(0);
    const counts = messages.map((_, i) => answerBlocks(messages.slice(0, i + 1), ID, articles).blocks.length);
    expect(counts).toEqual([0, 1, 2, 3]);
  });

  it('one answer holds blocks grounding leaves out: they are dropped and reported', () => {
    const { blocks, issues } = answerBlocks(fixtures[1].messages, ID, articles);
    expect(blocks.map((b) => b.type)).toEqual(['article', 'articles', 'list']);
    const text = issues.join('\n');
    expect(text).toContain('a-case-study-that-does-not-exist');
    expect(text).toContain('not a Contentful asset');
    expect(text).toContain('Carousel');
  });
});

describe('pf-answer', () => {
  async function mount(fixture: number) {
    const el = Object.assign(document.createElement('pf-answer') as PfAnswer, {
      messages: chatFixtures(list, ID)[fixture].messages,
      articles,
      catalogId: ID,
      heading: 'A question',
    });
    const issues = new Promise<Issue[]>((resolve) => el.addEventListener('pf-issues', (e) => resolve((e as CustomEvent<Issue[]>).detail), { once: true }));
    document.body.append(el);
    await el.updateComplete;
    return { el, issues: await issues };
  }

  it('lays the blocks out on a canvas titled by the question: a card per case study, other blocks as section tiles across the row', async () => {
    const { el } = await mount(0);
    const canvas = el.querySelector('pf-canvas');
    expect(canvas?.getAttribute('heading')).toBe('A question');
    const tiles = [...(canvas?.children ?? [])];
    expect(tiles.every((t) => t.localName === 'pf-card')).toBe(true);
    const card = tiles.find((t) => t.getAttribute('href'));
    expect(card?.getAttribute('href')).toBe('/articles/design-systems');
    expect(card?.getAttribute('card-title')).toBe('Design Systems');
    expect(card?.getAttribute('subtitle')).toBe('A client');
    expect(card?.querySelector('img[slot="media"]')?.getAttribute('src')).toContain('fm=webp');
    const sections = tiles.filter((t) => t.getAttribute('data-span') === 'full');
    expect(sections.map((t) => t.getAttribute('data-block'))).toEqual(['article', 'list']);
    expect(sections[0].querySelector('pf-article')).not.toBeNull();
  });

  it('reports what grounding left out', async () => {
    const { el, issues } = await mount(1);
    expect(issues.length).toBe(3);
    expect(el.querySelectorAll('pf-canvas > pf-card[href]').length).toBe(1);
  });

  it('a tile link asks the app first (pf-navigate); cancelled, the browser does not follow it', async () => {
    const { el } = await mount(0);
    let href = '';
    el.addEventListener('pf-navigate', (e) => {
      href = (e as CustomEvent<{ href: string }>).detail.href;
      e.preventDefault();
    });
    const link = document.createElement('a');
    link.href = '/articles/design-systems';
    el.querySelector('pf-card')?.append(link);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
    link.dispatchEvent(click);
    expect(href).toBe('/articles/design-systems');
    expect(click.defaultPrevented).toBe(true);
  });
});
