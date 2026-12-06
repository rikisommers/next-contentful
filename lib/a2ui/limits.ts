/**
 * Spending guards for the A2UI agent: a per-visitor rate limit and a daily cap.
 *
 * Counts live in memory, so each server instance keeps its own: a best effort that stops
 * bursts and runaway loops. The hard ceiling is the spend limit on the Anthropic account.
 * @module lib/a2ui/limits
 */

export interface Limits {
  /** Questions per visitor per window. */
  perVisitor: number;
  windowMs: number;
  /** Questions per UTC day across all visitors (per instance). */
  perDay: number;
}

const toInt = (value: string | undefined, fallback: number) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Limits from A2UI_RATE_LIMIT (per visitor per 10 minutes, default 5) and A2UI_DAILY_LIMIT (default 200). */
export function limitsFromEnv(env: Record<string, string | undefined> = process.env): Limits {
  return { perVisitor: toInt(env.A2UI_RATE_LIMIT, 5), windowMs: 10 * 60_000, perDay: toInt(env.A2UI_DAILY_LIMIT, 200) };
}

export type LimitResult = { ok: true } | { ok: false; reason: 'visitor' | 'daily'; retryAfterSeconds: number };

/** A limiter with its own counters. `check` records the question when it is allowed. */
export function createLimiter(limits: Limits, now: () => number = Date.now) {
  const visits = new Map<string, number[]>();
  let day = '';
  let today = 0;

  return function check(visitor: string): LimitResult {
    const t = now();
    const date = new Date(t).toISOString().slice(0, 10);
    if (date !== day) {
      day = date;
      today = 0;
    }
    if (today >= limits.perDay) {
      const midnight = Date.parse(`${date}T00:00:00Z`) + 86_400_000;
      return { ok: false, reason: 'daily', retryAfterSeconds: Math.ceil((midnight - t) / 1000) };
    }
    const recent = (visits.get(visitor) ?? []).filter((at) => t - at < limits.windowMs);
    if (recent.length >= limits.perVisitor) {
      return { ok: false, reason: 'visitor', retryAfterSeconds: Math.ceil((recent[0] + limits.windowMs - t) / 1000) };
    }
    recent.push(t);
    visits.set(visitor, recent);
    today += 1;
    // Keep the map small: forget visitors with nothing in the window.
    if (visits.size > 5000) for (const [k, v] of visits) if (!v.some((at) => t - at < limits.windowMs)) visits.delete(k);
    return { ok: true };
  };
}
