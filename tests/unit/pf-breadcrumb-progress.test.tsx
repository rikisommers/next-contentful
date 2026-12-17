import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-breadcrumb';
import { clamp, stepStates } from '../../elements/components/pf-progress-bar';
import type { PfBreadcrumb } from '../../elements/components/pf-breadcrumb';

afterEach(() => document.body.replaceChildren());

describe('pf-progress-bar maths', () => {
  it('clamps values', () => {
    expect(clamp(140, 0, 100)).toBe(100);
    expect(clamp(-3, 0, 100)).toBe(0);
    expect(clamp('x', 0, 100)).toBe(0);
  });

  it('marks steps before, at and after the current one', () => {
    expect(stepStates(3, 2)).toEqual(['complete', 'current', 'pending']);
    expect(stepStates(3, 0)).toEqual(['pending', 'pending', 'pending']);
    expect(stepStates(3, 9)).toEqual(['complete', 'complete', 'current']);
    expect(stepStates(1, 1)).toEqual([]);
  });
});

describe('pf-breadcrumb', () => {
  it('renders values as items, the last current, with prefixes', async () => {
    document.body.innerHTML = '<pf-breadcrumb></pf-breadcrumb>';
    const crumbs = document.querySelector<PfBreadcrumb>('pf-breadcrumb')!;
    crumbs.values = ['A', 'B'];
    crumbs.getPrefix = (i) => String(i + 1);
    crumbs.prefixDelimiter = '. ';
    await crumbs.updateComplete;
    const items = [...crumbs.shadowRoot!.querySelectorAll('pf-breadcrumb-item')];
    expect(items.map((i) => [i.getAttribute('label'), i.hasAttribute('current')])).toEqual([['1. A', false], ['2. B', true]]);
  });
});
