import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../elements/site/pf-answer';
import type { PfAnswer } from '../../elements/site/pf-answer';
import { answerBlocks } from '../../elements/site/pf-page';
import { chatFixtures, FIXTURE_QUESTIONS } from '../../lib/a2ui/fixtures';
import type { Issue } from '../../lib/a2ui/surface';
import { CHAT_ERRORS, FAILED, NO_FIXTURE, STOPPED, createChat, isStreaming } from '../../lib/chat';
import { FALLBACK_STARTERS, chatConfig } from '../../lib/contentful/global';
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

describe('chat state (lib/chat.ts)', () => {
  const data = { catalogId: ID, articles, fixtures: chatFixtures(list, ID) };

  async function loaded() {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => data }));
    const c = createChat({ pace: 10, delay: 5 });
    await c.load();
    return c;
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('replays a saved answer one message at a time and puts it on the canvas', async () => {
    const c = await loaded();
    vi.useFakeTimers();
    c.ask(FIXTURE_QUESTIONS[0]);
    expect(c.state.waiting).toBe(true);
    await vi.advanceTimersByTimeAsync(5);
    const answer = c.state.answers[0];
    expect(c.state.selected).toBe(answer.id);
    expect(isStreaming(answer)).toBe(true);
    await vi.advanceTimersByTimeAsync(200);
    expect(isStreaming(c.state.answers[0])).toBe(false);
    expect(c.state.messages.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('stop cuts the answer where it is and says so; New thread clears it', async () => {
    const c = await loaded();
    vi.useFakeTimers();
    c.ask(FIXTURE_QUESTIONS[1]);
    await vi.advanceTimersByTimeAsync(20);
    c.stop();
    const answer = c.state.answers[0];
    expect(isStreaming(answer)).toBe(false);
    expect(answer.all.length).toBeLessThan(data.fixtures[1].messages.length);
    expect(c.state.messages.at(-1)?.content).toBe(STOPPED);
    c.newThread();
    expect(c.state).toMatchObject({ messages: [], answers: [], selected: null });
  });

  it('shows the errors by a word in the question, and says when there is no saved answer', async () => {
    const c = await loaded();
    vi.useFakeTimers();
    c.ask('hit the limit');
    await vi.advanceTimersByTimeAsync(5);
    expect(c.state.messages.at(-1)).toMatchObject({ error: true, errorMessage: CHAT_ERRORS.limit });
    c.ask('Something else entirely');
    await vi.advanceTimersByTimeAsync(5);
    expect(c.state.messages.at(-1)?.content).toBe(NO_FIXTURE);
  });

  it('reports a failed load, and tries again next time', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    const c = createChat();
    await c.load();
    expect(c.state.failed).toMatch(/couldn't be loaded/);
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => data }));
    await c.load();
    expect(c.state.data?.fixtures).toHaveLength(3);
  });
});

describe('live chat (lib/chat.ts, the chat flag)', () => {
  const answer = chatFixtures(list, ID)[0];
  const reply = (status: number, body: unknown) =>
    vi.fn(async () => ({ ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body }));
  /** A streamed answer: its lines, split into chunks at awkward places, with a hold before the end. */
  function streamed(lines: unknown[], hold?: Promise<void>) {
    const text = lines.map((l) => `${JSON.stringify(l)}\n`).join('');
    const cut = text.indexOf('\n') + 10; // the start line, then part of the next
    const chunks = [text.slice(0, 7), text.slice(7, cut), text.slice(cut)];
    const encoder = new TextEncoder();
    let i = 0;
    return vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/x-ndjson' },
      body: {
        getReader: () => ({
          read: async () => {
            if (i === chunks.length - 1 && hold) await hold;
            return i < chunks.length ? { done: false, value: encoder.encode(chunks[i++]) } : { done: true, value: undefined };
          },
        }),
      },
    }));
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function live() {
    const c = createChat({ pace: 10 });
    c.configure({ mode: 'live', starters: ['First?', 'Second?'] });
    return c;
  }

  it('takes its starters from the app and loads no saved answers', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const c = live();
    expect(c.state.starters).toEqual(['First?', 'Second?']);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('posts the question and applies each message as it streams, with its own grounding', async () => {
    let release!: () => void;
    const hold = new Promise<void>((r) => (release = r));
    const lines = [
      { type: 'start', surfaceId: 's', catalogId: ID, articles: { dashboards: articles.dashboards } },
      ...answer.messages.map((message) => ({ type: 'message', message })),
      { type: 'done' },
    ];
    const fetch = streamed(lines, hold);
    vi.stubGlobal('fetch', fetch);
    const c = live();
    c.ask('What about dashboards?');
    expect(c.state.waiting).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/api/a2ui/answer', expect.objectContaining({ method: 'POST', body: JSON.stringify({ question: 'What about dashboards?' }) }));
    await vi.waitFor(() => expect(c.state.answers).toHaveLength(1));
    const [a] = c.state.answers;
    expect(a).toMatchObject({ question: 'What about dashboards?', catalogId: ID, articles: { dashboards: articles.dashboards } });
    expect(c.state.selected).toBe(a.id);
    expect(c.state.waiting).toBe(false);
    expect(isStreaming(c.state.answers[0])).toBe(true);
    release();
    await vi.waitFor(() => expect(isStreaming(c.state.answers[0])).toBe(false));
    expect(c.state.answers[0].all).toEqual(answer.messages);
    expect(c.state.answers[0].applied).toBe(answer.messages.length);
  });

  it("shows the API's error in the thread, or a general one", async () => {
    vi.stubGlobal('fetch', reply(429, { error: 'Too many questions. Try again in a few minutes.' }));
    const c = live();
    c.ask('Again?');
    await vi.waitFor(() => expect(c.state.messages.at(-1)).toMatchObject({ error: true, errorMessage: 'Too many questions. Try again in a few minutes.' }));
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));
    c.ask('Offline?');
    await vi.waitFor(() => expect(c.state.messages.at(-1)).toMatchObject({ error: true, errorMessage: FAILED }));
    expect(c.state.answers).toHaveLength(0);
  });

  it('keeps the blocks that arrived when the stream ends in an error', async () => {
    vi.stubGlobal('fetch', streamed([
      { type: 'start', surfaceId: 's', catalogId: ID, articles: {} },
      { type: 'message', message: answer.messages[0] },
      { type: 'error', error: 'The answer was incomplete. Try a narrower question.' },
    ]));
    const c = live();
    c.ask('Long?');
    await vi.waitFor(() => expect(c.state.messages.at(-1)).toMatchObject({ error: true, errorMessage: 'The answer was incomplete. Try a narrower question.' }));
    expect(c.state.answers[0]).toMatchObject({ applied: 1, open: false });
  });

  it('stop cancels a question still waiting', async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => ((signal = init.signal ?? undefined), new Promise(() => {}))));
    const c = live();
    c.ask('Slow?');
    c.stop();
    expect(signal?.aborted).toBe(true);
    expect(c.state.waiting).toBe(false);
    expect(c.state.messages.at(-1)?.content).toBe(STOPPED);
  });
});

describe('chat config (lib/contentful/global.ts)', () => {
  afterEach(() => vi.unstubAllEnvs());
  const on = () => {
    vi.stubEnv('FEATURE_CHAT', 'true');
    vi.stubEnv('A2UI_AGENT_ENABLED', 'true');
    vi.stubEnv('FEATURE_A2UI_CATALOG', 'true');
  };

  it('is live with the settings entry\'s starters when the flag is on', () => {
    on();
    expect(chatConfig({ chatStarters: [' One? ', '', 'Two?'] })).toEqual({ mode: 'live', starters: ['One?', 'Two?'] });
    expect(chatConfig(null)).toEqual({ mode: 'live', starters: FALLBACK_STARTERS });
  });

  it('is the mock-up in development and nothing elsewhere when the flag is off', () => {
    vi.stubEnv('FEATURE_CHAT', 'false');
    vi.stubEnv('NODE_ENV', 'development');
    expect(chatConfig(null)?.mode).toBe('mock');
    vi.stubEnv('NODE_ENV', 'production');
    expect(chatConfig(null)).toBeNull();
  });
});
