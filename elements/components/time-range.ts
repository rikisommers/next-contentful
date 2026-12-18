/**
 * Time ranges for `pf-time-range-picker`: relative presets (`15m`, `24h`, `7d`, `3mo`, `1y`, `today`,
 * `all`), absolute ranges written as an ISO 8601 interval of local times
 * (`2026-12-01T09:00/2026-12-02T17:00`; dates alone include the end day; an end of `now` stays now),
 * and their labels. Pure: every function that depends on the time takes `now`.
 * @module elements/components/time-range
 */
import { timeRange as en } from './messages/time-range';

/** The messages the time range helpers use (the `timeRange` group of `messages-en.ts`). */
export type TimeRangeMessages = typeof en;

/** Fills `{name}` placeholders (as `format` in `i18n.ts`, which this pure module doesn't load). */
const format = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));

export type TimeUnit = 'm' | 'h' | 'd' | 'w' | 'mo' | 'y';

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface TimePreset {
  value: string;
  label: string;
}

const UNIT_MS: Record<'m' | 'h' | 'd' | 'w', number> = { m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
const UNIT_KEY: Record<TimeUnit, string> = { m: 'unitM', h: 'unitH', d: 'unitD', w: 'unitW', mo: 'unitMo', y: 'unitY' };
const unitWord = (unit: TimeUnit, amount: number, t: TimeRangeMessages): string =>
  t[`${UNIT_KEY[unit]}${amount === 1 ? 'One' : 'Other'}` as keyof TimeRangeMessages];

/** The units a relative range can be written in, shortest first. */
export const TIME_UNITS: TimeUnit[] = ['m', 'h', 'd', 'w', 'mo', 'y'];
export const unitName = (unit: TimeUnit, amount = 2, t: TimeRangeMessages = en): string => unitWord(unit, amount, t);

/** Where "All time" starts when nothing limits it. */
export const ALL_TIME_START = new Date(1985, 0, 1);

/** `now` less a duration; months and years by the calendar. */
export function subtract(now: Date, amount: number, unit: TimeUnit): Date {
  if (unit === 'mo' || unit === 'y') {
    const date = new Date(now);
    const months = unit === 'y' ? amount * 12 : amount;
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() - months);
    date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
    return date;
  }
  return new Date(now.getTime() - amount * UNIT_MS[unit]);
}

/** The presets offered when the page writes none. */
export const DEFAULT_PRESETS = ['15m', '1h', '24h', '7d', '30d', 'today', 'yesterday'];

/** `15m` → `{ amount: 15, unit: 'm' }`; anything else → null. */
export function parseDuration(value: string): { amount: number; unit: TimeUnit } | null {
  const match = /^(\d+)\s*(mo|y|m|h|d|w)$/.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  return amount > 0 ? { amount, unit: match[2] as TimeUnit } : null;
}

/** Whether a value is a relative preset (a duration, `today` or `yesterday`). */
export const isPreset = (value: string): boolean => value === 'today' || value === 'yesterday' || value === 'all' || parseDuration(value) !== null;

/** The English label for a preset: "Last 15 minutes", "Today". */
export function presetLabel(value: string, t: TimeRangeMessages = en): string {
  if (value === 'today') return t.today;
  if (value === 'yesterday') return t.yesterday;
  if (value === 'all') return t.allTime;
  const duration = parseDuration(value);
  if (!duration) return value;
  const unit = unitWord(duration.unit, duration.amount, t);
  return duration.amount === 1 ? format(t.lastOne, { unit }) : format(t.lastMany, { n: duration.amount, unit });
}

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const pad = (n: number): string => String(n).padStart(2, '0');

/** A date as a `datetime-local` value, in local time to the minute: `2026-12-01T09:00`. */
export function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A `datetime-local` value (or a date alone, meaning its midnight) as a local date; null if it isn't one. */
export function fromLocalInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = match;
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  return date.getMonth() === Number(mo) - 1 ? date : null;
}

/** An absolute range as the value: `start/end` in local time. */
export const intervalValue = (range: TimeRange): string => `${toLocalInput(range.start)}/${toLocalInput(range.end)}`;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Whether a custom value is dates alone (`2026-12-01/2026-12-03`). */
export const isDateOnly = (value: string): boolean => value.split('/').every((part) => DATE_ONLY.test(part) || part === 'now') && DATE_ONLY.test(value.split('/')[0] ?? '');

/**
 * The range a value stands for at `now`: a preset ends now (today and yesterday are whole days; `all`
 * starts at `earliest`, or 1985). An end of `now` is now; an end date alone includes that day. Null if
 * invalid.
 */
export function resolveRange(value: string, now: Date = new Date(), earliest?: Date | null): TimeRange | null {
  if (value === 'all') return { start: earliest ?? ALL_TIME_START, end: now };
  if (value === 'today') return { start: startOfDay(now), end: now };
  if (value === 'yesterday') {
    const end = startOfDay(now);
    return { start: new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1), end };
  }
  const duration = parseDuration(value);
  if (duration) return { start: subtract(now, duration.amount, duration.unit), end: now };
  const [from, to, extra] = value.split('/');
  if (extra !== undefined || !from || !to) return null;
  const start = fromLocalInput(from);
  const day = DATE_ONLY.test(to) ? fromLocalInput(to) : null;
  const end = to === 'now' ? now : day ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1) : fromLocalInput(to);
  return start && end && start < end ? { start, end } : null;
}

/** "5 minutes", "2 hours", "7 days": a length of time in its largest whole unit. */
export function formatSeconds(seconds: number, t: TimeRangeMessages = en): string {
  const units: [number, TimeUnit][] = [[86_400, 'd'], [3_600, 'h'], [60, 'm']];
  for (const [size, unit] of units) {
    if (seconds >= size && seconds % size === 0) return format(t.amountUnit, { n: seconds / size, unit: unitWord(unit, seconds / size, t) });
  }
  return format(t.seconds, { n: seconds });
}

/** Why a custom range can't be used, or null when it can. `minSeconds` is the shortest it may be. */
export function rangeError(
  start: Date | null,
  end: Date | null,
  min?: Date | null,
  max?: Date | null,
  minSeconds = 0,
  t: TimeRangeMessages = en,
  locale?: string,
): string | null {
  if (!start) return t.enterStart;
  if (!end) return t.enterEnd;
  if (end <= start) return t.endAfterStart;
  if (min && start < min) return format(t.startNotBefore, { date: formatDate(min, locale) });
  if (max && end > max) return format(t.endNotAfter, { date: formatDate(max, locale) });
  if (minSeconds > 0 && (end.getTime() - start.getTime()) / 1000 < minSeconds) return format(t.rangeAtLeast, { duration: formatSeconds(minSeconds, t) });
  return null;
}

const dateTime = (locale?: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (date: Date, locale?: string): string => dateTime(locale).format(date);

/** "Dec 1, 2026, 9:00 AM – 5:00 PM": the shared parts said once. `dateOnly` leaves out the times (the end is exclusive, so the day before it is shown). */
export function formatRange(range: TimeRange, locale?: string, dateOnly = false): string {
  if (dateOnly) {
    const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
    const last = new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate() - 1);
    if (last <= range.start) return format.format(range.start);
    return typeof format.formatRange === 'function' ? format.formatRange(range.start, last) : `${format.format(range.start)} – ${format.format(last)}`;
  }
  const format = dateTime(locale);
  return typeof format.formatRange === 'function'
    ? format.formatRange(range.start, range.end)
    : `${format.format(range.start)} – ${format.format(range.end)}`;
}

/** The text for a value: a preset's label, or the absolute range. */
export function valueLabel(value: string, presets: TimePreset[], locale?: string, t: TimeRangeMessages = en): string {
  const preset = presets.find((p) => p.value === value);
  if (preset) return preset.label;
  if (isPreset(value)) return presetLabel(value, t);
  const range = resolveRange(value);
  if (!range) return '';
  if (value.endsWith('/now')) {
    const start = fromLocalInput(value.split('/')[0])!;
    return format(t.untilNow, { start: isDateOnly(value) ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(start) : formatDate(start, locale) });
  }
  return formatRange(range, locale, isDateOnly(value));
}
