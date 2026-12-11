/**
 * Date formatting for `pf-relative-time`, Lit-free, so the server can render the same absolute
 * date as the element's fallback text.
 * @module elements/components/relative-time
 */

export type RelativeFormat = 'auto' | 'relative' | 'date';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The value and unit to say how far `date` is from `now`, rounded ("3 days", "2 weeks"). */
export function relativeParts(date: Date, now: Date): { value: number; unit: Intl.RelativeTimeFormatUnit } {
  const seconds = (date.getTime() - now.getTime()) / 1000;
  const abs = Math.abs(seconds);
  const round = (n: number) => Math.round(n) || 0; // no -0
  if (abs < 45) return { value: 0, unit: 'second' };
  if (abs < 45 * MINUTE) return { value: round(seconds / MINUTE), unit: 'minute' };
  if (abs < 22 * HOUR) return { value: round(seconds / HOUR), unit: 'hour' };
  if (abs < 7 * DAY) return { value: round(seconds / DAY), unit: 'day' };
  if (abs < 28 * DAY) return { value: round(seconds / (7 * DAY)), unit: 'week' };
  if (abs < 320 * DAY) return { value: round(seconds / (30.44 * DAY)), unit: 'month' };
  return { value: round(seconds / (365.25 * DAY)), unit: 'year' };
}

/** "3 days ago", "yesterday", "in 2 hours", "now". */
export function formatRelative(date: Date, now: Date, locale?: string): string {
  const { value, unit } = relativeParts(date, now);
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(value, unit);
}

/** "Dec 12, 2026". Pass `timeZone: 'UTC'` for text that must match between server and browser. */
export function formatDate(date: Date, locale?: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone }).format(date);
}

/** The full date and time, for the hover title. */
export function formatDateTime(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }).format(date);
}

/**
 * What the element shows: relative within `thresholdDays` for `auto` (an absolute date after),
 * always relative for `relative`, always the date for `date`.
 */
export function formatTime(date: Date, now: Date, format: RelativeFormat, thresholdDays: number, locale?: string): string {
  if (format === 'date') return formatDate(date, locale);
  if (format === 'auto' && Math.abs(now.getTime() - date.getTime()) > thresholdDays * DAY * 1000) {
    return formatDate(date, locale);
  }
  return formatRelative(date, now, locale);
}

/** Seconds until the text could change: often while it counts minutes, rarely after. */
export function refreshAfter(date: Date, now: Date): number {
  const abs = Math.abs(date.getTime() - now.getTime()) / 1000;
  if (abs < HOUR) return 15;
  if (abs < DAY) return 5 * MINUTE;
  return HOUR;
}
