import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchGraphQL, buildSpaceFilter } from '../../lib/contentful/client';

describe('buildSpaceFilter', () => {
  it('returns filter string when space is provided', () => {
    const result = buildSpaceFilter('test-space');
    expect(result).toContain('test-space');
    expect(result).toContain('id_contains_some');
  });

  it('returns empty string when space is undefined', () => {
    const result = buildSpaceFilter();
    expect(result).toBe('');
  });

  it('returns empty string when space is empty string', () => {
    const result = buildSpaceFilter('');
    expect(result).toBe('');
  });
});

describe('fetchGraphQL', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns data null on non-200 response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
    });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await fetchGraphQL('{ test }', false);
    expect(result).toEqual({ data: null });
    consoleSpy.mockRestore();
  });

  it('returns parsed json on successful response', async () => {
    const mockData = { data: { page: { title: 'Test' } } };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const result = await fetchGraphQL('{ page { title } }', false);
    expect((result.data as any).page.title).toBe('Test');
  });

  it('logs errors but returns data when GraphQL errors present', async () => {
    const mockData = { data: { page: null }, errors: [{ message: 'Field not found' }] };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await fetchGraphQL('{ invalid }', false);
    expect(consoleSpy).toHaveBeenCalledWith('Contentful GraphQL errors:', mockData.errors);
    expect((result.data as any).page).toBeNull();
    consoleSpy.mockRestore();
  });
});

describe('dropUnresolvedLinks', () => {
  it('removes null items from nested collections and keeps everything else', async () => {
    const { dropUnresolvedLinks } = await import('../../lib/contentful/client');
    const data = {
      home: {
        csblocksCollection: {
          items: [
            { articlesCollection: { items: [{ slug: 'a' }, null, { slug: 'b' }] } },
            null,
          ],
        },
        tags: ['x', null],
        title: null,
      },
    };
    expect(dropUnresolvedLinks(data)).toEqual({
      home: {
        csblocksCollection: { items: [{ articlesCollection: { items: [{ slug: 'a' }, { slug: 'b' }] } }] },
        tags: ['x', null],
        title: null,
      },
    });
  });

  it('passes null and primitives through', async () => {
    const { dropUnresolvedLinks } = await import('../../lib/contentful/client');
    expect(dropUnresolvedLinks(null)).toBeNull();
    expect(dropUnresolvedLinks('x')).toBe('x');
  });
});

describe('fetchGraphQL unresolved links', () => {
  it('drops unresolved links and does not report them as errors', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { list: { items: [{ slug: 'a' }, null] } },
        errors: [{ message: "Link from entry 'x' to entry 'y' on field 'articles' cannot be resolved" }],
      }),
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await fetchGraphQL('{ test }');
    expect(result.data).toEqual({ list: { items: [{ slug: 'a' }] } });
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledOnce();
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
