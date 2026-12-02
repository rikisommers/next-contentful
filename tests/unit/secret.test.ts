import { describe, expect, it } from 'vitest';
import { secretMatches } from '../../lib/secret';

describe('secretMatches', () => {
  it('accepts the exact secret', () => {
    expect(secretMatches('s3cret', 's3cret')).toBe(true);
  });

  it('rejects a different or differently sized value', () => {
    expect(secretMatches('s3creT', 's3cret')).toBe(false);
    expect(secretMatches('s3cret-longer', 's3cret')).toBe(false);
  });

  it('never matches when either side is missing', () => {
    expect(secretMatches(undefined, 's3cret')).toBe(false);
    expect(secretMatches('', '')).toBe(false);
    expect(secretMatches('anything', undefined)).toBe(false);
  });

  it('rejects repeated query values', () => {
    expect(secretMatches(['s3cret', 's3cret'], 's3cret')).toBe(false);
  });
});
