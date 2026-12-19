import { afterEach, describe, it, expect, vi } from 'vitest';
import type { GetServerSidePropsContext } from 'next';
import { FLAGS, isEnabled, notFoundUnless, parseFlag, type FlagName } from '../../lib/flags';
import { buildSitemap } from '../../lib/seo-feeds';
import { buildSearchIndex } from '../../lib/search-index';

afterEach(() => vi.unstubAllEnvs());

const names = Object.keys(FLAGS) as FlagName[];

describe('parseFlag', () => {
  it('reads on and off words, and falls back otherwise', () => {
    for (const v of ['true', '1', 'on', 'YES', ' On ']) expect(parseFlag(v, false)).toBe(true);
    for (const v of ['false', '0', 'off', 'No']) expect(parseFlag(v, true)).toBe(false);
    for (const v of [undefined, '', 'maybe']) {
      expect(parseFlag(v, true)).toBe(true);
      expect(parseFlag(v, false)).toBe(false);
    }
  });
});

describe('flags', () => {
  it('each reads its own variable (no typos between env and read)', () => {
    for (const name of names) {
      vi.stubEnv(FLAGS[name].env, `sentinel-${name}`);
      expect(FLAGS[name].read()).toBe(`sentinel-${name}`);
    }
  });

  it('browser flags are NEXT_PUBLIC_, server flags are not', () => {
    for (const name of names) expect(FLAGS[name].env.startsWith('NEXT_PUBLIC_')).toBe(FLAGS[name].scope === 'browser');
  });

  it('uses the defaults when unset: paid, planned and experimental features off, the rest on', () => {
    for (const name of names) vi.stubEnv(FLAGS[name].env, '');
    const off = names.filter((n) => !isEnabled(n));
    expect(off.sort()).toEqual(['a2uiAgent', 'chat', 'mcp', 'pitchPages', 'splitView']);
  });

  it('can turn any feature off', () => {
    for (const name of names) {
      vi.stubEnv(FLAGS[name].env, 'off');
      expect(isEnabled(name)).toBe(false);
      expect(notFoundUnless(name)).toEqual({ notFound: true });
    }
  });

  it('keeps the agent off without the catalog', () => {
    vi.stubEnv('A2UI_AGENT_ENABLED', 'true');
    expect(isEnabled('a2uiAgent')).toBe(true);
    vi.stubEnv('FEATURE_A2UI_CATALOG', 'false');
    expect(isEnabled('a2uiAgent')).toBe(false);
  });

  it('keeps the chat off without the agent', () => {
    vi.stubEnv('FEATURE_CHAT', 'true');
    vi.stubEnv('A2UI_AGENT_ENABLED', 'true');
    vi.stubEnv('FEATURE_A2UI_CATALOG', 'true');
    expect(isEnabled('chat')).toBe(true);
    vi.stubEnv('A2UI_AGENT_ENABLED', 'false');
    expect(isEnabled('chat')).toBe(false);
  });
});

describe('routes switched off return 404 before fetching anything', () => {
  const ctx = { res: { setHeader: vi.fn(), write: vi.fn(), end: vi.fn() } } as unknown as GetServerSidePropsContext;
  const routes: [string, string, () => Promise<{ getServerSideProps: (c: GetServerSidePropsContext) => unknown }>][] = [
    ['search', 'NEXT_PUBLIC_FEATURE_SEARCH', () => import('../../pages/search.json')],
    ['rss', 'FEATURE_RSS', () => import('../../pages/feed.xml')],
    ['llms.txt', 'FEATURE_LLMS_FILES', () => import('../../pages/llms.txt')],
    ['llms-full.txt', 'FEATURE_LLMS_FILES', () => import('../../pages/llms-full.txt')],
    ['resume.json', 'FEATURE_RESUME_JSON', () => import('../../pages/resume.json')],
    ['tokens.css', 'FEATURE_TOKENS', () => import('../../pages/tokens.css')],
    ['tokens.json', 'FEATURE_TOKENS', () => import('../../pages/tokens.json')],
    ['a2ui catalog', 'FEATURE_A2UI_CATALOG', () => import('../../pages/a2ui/catalog.json')],
  ];
  for (const [label, env, load] of routes) {
    it(label, async () => {
      vi.stubEnv(env, 'false');
      const { getServerSideProps } = await load();
      await expect(getServerSideProps(ctx)).resolves.toEqual({ notFound: true });
    });
  }
});

describe('builders leave out switched-off sections', () => {
  const pages = [{ slug: 'home', updatedAt: null }];
  const articles = [{ slug: 'a', title: 'A', subtitle: null, skills: ['Design systems'], publishedAt: '2026-01-01', firstPublishedAt: null }];

  it('sitemap: tag pages and llms files', () => {
    expect(buildSitemap(pages as never, articles as never)).toMatch(/\/tags\/design-systems.*llms\.txt/s);
    const xml = buildSitemap(pages as never, articles as never, undefined, { tags: false, llmsFiles: false });
    expect(xml).not.toMatch(/\/tags|llms/);
    expect(xml).toContain('/articles/a');
  });

  it('search index: topics', () => {
    const kinds = (topics: boolean) => buildSearchIndex(pages as never, articles as never, {}, undefined, { topics }).entries.map((e) => e.kind);
    expect(kinds(true)).toContain('topic');
    expect(kinds(false)).not.toContain('topic');
  });
});
