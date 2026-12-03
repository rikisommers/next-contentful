import { timingSafeEqual } from 'node:crypto';

/**
 * Constant-time check of a submitted secret (header or query value) against the expected one.
 * False when either is missing, so an unset environment variable never matches.
 */
export function secretMatches(submitted: unknown, expected: string | undefined): boolean {
  if (typeof submitted !== 'string' || !submitted || !expected) return false;
  const a = Buffer.from(submitted);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
