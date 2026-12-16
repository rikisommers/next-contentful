/**
 * Time ranges for `pf-time-range-picker`: relative presets (`15m`, `24h`, `7d`, `today`), absolute
 * ranges written as an ISO 8601 interval of local times (`2026-12-01T09:00/2026-12-02T17:00`), and
 * their labels. Pure: every function that depends on the time takes `now`.
 * @module elements/components/time-range
 */

export type TimeUnit = 'm' | 'h' | 'd' | 'w';

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface TimePreset {
  value: string;
  label: string;
}

const UNIT_MS: Record<TimeUnit, number> = { m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
const UNIT_WORD: Record<TimeUnit, [string, string]> = {
  m: ['minute', 'minutes'],
  h: ['hour', 'hours'],
  d: ['day', 'days'],
  w: ['week', 'weeks'],
};

/** The presets offered when the page writes none. */
export const DEFAULT_PRESETS = ['15m', '1h', '24h', '7d', '30d', 'today', 'yesterday'];

/** `15m` → `{ amount: 15, unit: 'm' }`; anything else → null. */
export function parseDuration(value: string): { amount: number; unit: TimeUnit } | null {
  const match = /^(\d+)\s*([mhdw])$/.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  return amount > 0 ? { amount, unit: match[2] as TimeUnit } : null;
}

/** Whether a value is a relative preset (a duration, `today` or `yesterday`). */
export const isPreset = (value: string): boolean => value === 'today' || value === 'yesterday' || parseDuration(value) !== null;

/** The English label for a preset: "Last 15 minutes", "Today". */
export function presetLabel(value: string): string {
  if (value === 'today') return 'Today';
  if (value === 'yesterday') return 'Yesterday';
  const duration = parseDuration(value);
  if (!duration) return value;
  const [one, many] = UNIT_WORD[duration.unit];
  return duration.amount === 1 ? `Last ${one}` : `Last ${duration.amount} ${many}`;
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

/** The range a value stands for at `now`: a preset ends now (today and yesterday are whole days). Null if invalid. */
export function resolveRange(value: string, now: Date = new Date()): TimeRange | null {
  if (value === 'today') return { start: startOfDay(now), end: now };
  if (value === 'yesterday') {
    const end = startOfDay(now);
    return { start: new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1), end };
  }
  const duration = parseDuration(value);
  if (duration) return { start: new Date(now.getTime() - duration.amount * UNIT_MS[duration.unit]), end: now };
  const [from, to, extra] = value.split('/');
  if (extra !== undefined || !from || !to) return null;
  const start = fromLocalInput(from);
  const end = fromLocalInput(to);
  return start && end && start < end ? { start, end } : null;
}

/** Why a custom range can't be used, or null when it can. */
export function rangeError(start: Date | null, end: Date | null, min?: Date | null, max?: Date | null): string | null {
  if (!start) return 'Enter a start.';
  if (!end) return 'Enter an end.';
  if (end <= start) return 'The end must be after the start.';
  if (min && start < min) return `The start can't be before ${formatDate(min)}.`;
  if (max && end > max) return `The end can't be after ${formatDate(max)}.`;
  return null;
}

const dateTime = (locale?: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (date: Date, locale?: string): string => dateTime(locale).format(date);

/** "Dec 1, 2026, 9:00 AM – 5:00 PM": the shared parts said once. */
export function formatRange(range: TimeRange, locale?: string): string {
  const format = dateTime(locale);
  return typeof format.formatRange === 'function'
    ? format.formatRange(range.start, range.end)
    : `${format.format(range.start)} – ${format.format(range.end)}`;
}

/** The text for a value: a preset's label, or the absolute range. */
export function valueLabel(value: string, presets: TimePreset[], locale?: string): string {
  const preset = presets.find((p) => p.value === value);
  if (preset) return preset.label;
  if (isPreset(value)) return presetLabel(value);
  const range = resolveRange(value);
  return range ? formatRange(range, locale) : '';
}
