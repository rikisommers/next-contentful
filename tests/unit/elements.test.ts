import { afterEach, describe, it, expect, vi } from 'vitest';
import '../../elements';
import type { PfPage } from '../../elements';
import { highlightParts, reveal } from '../../elements/site/base';
import { sampleMessages } from '../../lib/a2ui/sample';
import type { A2uiMessage, Issue } from '../../lib/a2ui/surface';
import type { ArticleSummary } from '../../lib/blocks/types';

const ID = 'https://example.test/a2ui/catalog.json';
const IMG = 'https://images.ctfassets.net/space/asset/hero.png';
const list: ArticleSummary[] = [
  { slug: 'design-systems', title: 'Design Systems', img: { url: IMG, contentType: 'image/png' } },
  { slug: 'motion', title: 'Motion' },
] as ArticleSummary[];
const articles = Object.fromEntries(list.map((a) => [a.slug as string, a]));

async function mount(messages: A2uiMessage[], extra: Partial<PfPage> = {}) {
  const page = Object.assign(document.createElement('pf-page') as PfPage, { messages, articles, catalogId: ID, ...extra });
  const issues = new Promise<Issue[]>((resolve) => page.addEventListener('pf-issues', (e) => resolve((e as CustomEvent<Issue[]>).detail), { once: true }));
  document.body.append(page);
  await page.updateComplete;
  // Block elements render in their own update after the page.
  await Promise.all([...page.querySelectorAll('*')].map((el) => (el as Partial<PfPage>).updateComplete));
  return { page, issues: await issues };
}

const answer = (children: string[], components: object[]): A2uiMessage[] => [
  {
    version: '1.0',
    createSurface: { surfaceId: 's', catalogId: ID, components: [{ id: 'root', component: 'Page', children }, ...(components as never[])] },
  },
];

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('pf-page', () => {
  it('renders the sample answer with one element per block, in light DOM', async () => {
    const { page, issues } = await mount(sampleMessages(list, ID));
    expect(page.shadowRoot).toBeNull();
    const tags = [...page.querySelectorAll('.pf-page > *')].map((el) => el.localName);
    expect(tags).toEqual(expect.arrayContaining(['pf-hero', 'pf-intro', 'pf-section-header', 'pf-article', 'pf-case-studies', 'pf-list', 'pf-quote', 'pf-code']));
    expect(page.querySelector('.pf-hero__title')?.textContent).toContain('answer');
    expect(page.querySelector('.pf-hero__word--highlight')?.textContent).toBe('answer');
    // The sample includes a component from another catalog, which is reported, not rendered.
    expect(issues.length).toBeGreaterThan(0);
  });

  it('installs its styles once', async () => {
    await mount(sampleMessages(list, ID));
    await mount(sampleMessages(list, ID));
    expect(document.querySelectorAll('style#pf-elements')).toHaveLength(1);
  });

  it('links cards only to known case studies, with an optional base', async () => {
    const { page, issues } = await mount(
      answer(['work'], [{ id: 'work', component: 'CaseStudies', slugs: ['design-systems', 'made-up'], display: 'grid' }]),
      { base: 'https://example.test/' }
    );
    const links = [...page.querySelectorAll<HTMLAnchorElement>('.pf-case-studies__card')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['https://example.test/articles/design-systems']);
    expect(issues.join(' ')).toContain('made-up');
    expect(page.querySelector('.pf-case-studies__card img')?.getAttribute('src')).toContain('fm=webp');
  });

  it('leaves out images that are not from Contentful and links that are not https', async () => {
    const { page } = await mount(
      answer(
        ['ok', 'img', 'embed'],
        [
          { id: 'ok', component: 'Image', image: { url: IMG, description: 'A hero' } },
          { id: 'img', component: 'Image', image: { url: 'https://evil.test/x.png', description: 'x' } },
          { id: 'embed', component: 'Embed', url: 'http://example.test', title: 'Insecure' },
        ]
      )
    );
    expect([...page.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([expect.stringContaining('ctfassets.net')]);
    expect(page.querySelector('.pf-embed')).toBeNull();
  });

  it('re-renders as messages arrive', async () => {
    const messages = sampleMessages(list, ID);
    const { page } = await mount(messages.slice(0, 1));
    const before = page.querySelectorAll('.pf-page > *').length;
    page.messages = messages;
    await page.updateComplete;
    expect(page.querySelectorAll('.pf-page > *').length).toBeGreaterThan(before);
  });
});

describe('reveal', () => {
  it('does nothing for reduced motion, so content is never hidden', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const el = document.createElement('div');
    reveal(el, [el]);
    expect(el.hasAttribute('data-pf-pending')).toBe(false);
  });

  it('hides targets until they enter the viewport, and the cleanup shows them', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let fire: (entries: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: typeof fire) {
          fire = cb;
        }
        observe() {}
        disconnect() {}
      }
    );
    const root = document.createElement('div');
    const a = document.createElement('span');
    const b = document.createElement('span');
    const cleanup = reveal(root, [a, b]);
    expect(a.hasAttribute('data-pf-pending')).toBe(true);
    fire([{ isIntersecting: true }]);
    expect(a.hasAttribute('data-pf-pending') || b.hasAttribute('data-pf-pending')).toBe(false);
    b.setAttribute('data-pf-pending', '');
    cleanup();
    expect(b.hasAttribute('data-pf-pending')).toBe(false);
  });
});

describe('highlightParts', () => {
  it('splits out __highlighted__ words', () => {
    expect(highlightParts('A __bold__ move')).toEqual([
      { text: 'A ', highlight: false },
      { text: 'bold', highlight: true },
      { text: ' move', highlight: false },
    ]);
  });
});
