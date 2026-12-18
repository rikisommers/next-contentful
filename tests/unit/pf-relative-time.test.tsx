import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import '../../elements/components/pf-relative-time';
import type { PfRelativeTime } from '../../elements/components/pf-relative-time';
import { formatDate, formatRelative, formatTime, refreshAfter, relativeParts } from '../../elements/components/relative-time';

const NOW = new Date('2026-12-12T12:00:00Z');
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('relative-time helpers', () => {
  it('picks a rounded unit for the distance', () => {
    expect(relativeParts(ago(10), NOW)).toEqual({ value: 0, unit: 'second' });
    expect(relativeParts(ago(5 * 60), NOW)).toEqual({ value: -5, unit: 'minute' });
    expect(relativeParts(ago(3 * 3600), NOW)).toEqual({ value: -3, unit: 'hour' });
    expect(relativeParts(ago(2 * 86400), NOW)).toEqual({ value: -2, unit: 'day' });
    expect(relativeParts(ago(15 * 86400), NOW)).toEqual({ value: -2, unit: 'week' });
    expect(relativeParts(ago(90 * 86400), NOW)).toEqual({ value: -3, unit: 'month' });
    expect(relativeParts(ago(800 * 86400), NOW)).toEqual({ value: -2, unit: 'year' });
    expect(relativeParts(new Date(NOW.getTime() + 2 * 3600 * 1000), NOW)).toEqual({ value: 2, unit: 'hour' });
  });

  it('says it in words', () => {
    expect(formatRelative(ago(10), NOW, 'en')).toBe('now');
    expect(formatRelative(ago(86400), NOW, 'en')).toBe('yesterday');
    expect(formatRelative(ago(3 * 86400), NOW, 'en')).toBe('3 days ago');
  });

  it('switches to the date past the threshold in auto', () => {
    const old = ago(60 * 86400);
    expect(formatTime(old, NOW, 'auto', 30, 'en')).toBe(formatDate(old, 'en'));
    expect(formatTime(old, NOW, 'relative', 30, 'en')).toBe('2 months ago');
    expect(formatTime(ago(86400), NOW, 'date', 30, 'en')).toBe(formatDate(ago(86400), 'en'));
  });

  it('formats a fixed date for the server in UTC', () => {
    expect(formatDate(new Date('2026-03-01T23:30:00Z'), 'en', 'UTC')).toBe('Mar 1, 2026');
  });

  it('refreshes often while counting minutes, rarely after', () => {
    expect(refreshAfter(ago(60), NOW)).toBe(15);
    expect(refreshAfter(ago(2 * 3600), NOW)).toBe(300);
    expect(refreshAfter(ago(2 * 86400), NOW)).toBe(3600);
  });
});

describe('pf-relative-time', () => {
  it('keeps the fallback date in the server HTML', () => {
    expect(renderToString(<pf-relative-time><time dateTime="2026-12-10T00:00:00Z">Dec 10, 2026</time></pf-relative-time>)).toBe(
      '<pf-relative-time><time dateTime="2026-12-10T00:00:00Z">Dec 10, 2026</time></pf-relative-time>',
    );
  });

  it('reads the date from its <time> and says it relative to now', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(NOW);
    document.body.innerHTML = '<div lang="en"><pf-relative-time><time datetime="2026-12-10T12:00:00Z">Dec 10, 2026</time></pf-relative-time></div>';
    const el = document.querySelector('pf-relative-time') as PfRelativeTime;
    await act(async () => { await el.updateComplete; });
    const time = el.shadowRoot!.querySelector('time')!;
    expect(time.textContent).toBe('2 days ago');
    expect(time.getAttribute('datetime')).toBe('2026-12-10T12:00:00.000Z');
    expect(time.title).toContain('2026');
    vi.setSystemTime(new Date(NOW.getTime() + 86400 * 1000));
    await act(async () => { vi.advanceTimersByTime(3600 * 1000); await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('time')!.textContent).toBe('3 days ago');
  });

  it('shows the fallback when the date can\'t be read', async () => {
    document.body.innerHTML = '<pf-relative-time datetime="soon">Some day</pf-relative-time>';
    const el = document.querySelector('pf-relative-time') as PfRelativeTime;
    await act(async () => { await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('time')).toBeNull();
  });
});

describe('pf-relative-time, more', () => {
  it('takes epoch milliseconds or a Date, and refreshes on a pinned update-interval', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(NOW);
    document.body.innerHTML = `<div lang="en"><pf-relative-time datetime="${ago(3 * 86400).getTime()}" update-interval="1000"></pf-relative-time></div>`;
    const el = document.querySelector('pf-relative-time') as PfRelativeTime;
    await act(async () => { await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('time')!.textContent).toBe('3 days ago');
    // Days old: the default would wait an hour; the pinned interval refreshes after a second.
    vi.setSystemTime(new Date(NOW.getTime() + 86400 * 1000));
    await act(async () => { vi.advanceTimersByTime(1000); await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('time')!.textContent).toBe('4 days ago');
    await act(async () => { el.datetime = new Date(Date.now() + 86400 * 1000); await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('time')!.textContent).toMatch(/tomorrow|in 1 day/);
  });

  it('reads a year-only date as a year, not as milliseconds', async () => {
    document.body.innerHTML = '<pf-relative-time datetime="2024" format="date">2024</pf-relative-time>';
    const el = document.querySelector('pf-relative-time') as PfRelativeTime;
    await act(async () => { await el.updateComplete; });
    expect(el.shadowRoot!.querySelector('time')!.getAttribute('datetime')).toMatch(/^2024-/);
  });
});
