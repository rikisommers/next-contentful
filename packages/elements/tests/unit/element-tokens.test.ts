import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getToken, referenceOf, TOKEN_GROUPS, TOKENS, tokensCss } from '../../src/tokens';

describe('element tokens', () => {
  it('tokens.css is written from the catalogue (run `yarn tokens:css`)', () => {
    expect(readFileSync(join(__dirname, '../../src/tokens.css'), 'utf8')).toBe(tokensCss());
  });

  it('names each token once', () => {
    const names = TOKENS.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('refers only to tokens that exist', () => {
    const refs = TOKENS.flatMap((t) => [t.light, t.dark ?? ''].flatMap((v) => [...v.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])));
    expect(refs.filter((name) => !getToken(name))).toEqual([]);
  });

  it('keeps the three tiers in order, and components off primitives where a semantic token exists', () => {
    const tiers = TOKEN_GROUPS.map((g) => g.tier);
    expect(tiers.indexOf('component')).toBeGreaterThan(tiers.lastIndexOf('primitive'));
    expect(getToken('--token-text-foreground')).toMatchObject({ tier: 'semantic', type: 'color' });
    expect(getToken('--token-input-height')).toMatchObject({ tier: 'component', type: 'dimension' });
    expect(getToken('--token-font-family-base')!.type).toBe('fontFamily');
    expect(referenceOf('var(--token-surface-1)')).toBe('--token-surface-1');
    expect(referenceOf('color-mix(in srgb, var(--a) 50%, white)')).toBeNull();
  });
});
