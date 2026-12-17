import { describe, expect, it } from 'vitest';
import { CHART_PALETTES, chartColor, paletteSize } from '../../elements/components/chart-palette';
import { getToken } from '../../elements/components/tokens';

describe('chart palettes', () => {
  it('has a token for every colour of every palette', () => {
    for (const palette of CHART_PALETTES) {
      for (let n = 1; n <= paletteSize(palette); n++) expect(getToken(`--chart-${palette}-${n}`), `${palette} ${n}`).toBeTruthy();
      expect(getToken(`--chart-${palette}-${paletteSize(palette) + 1}`)).toBeUndefined();
    }
  });

  it('reads the page override, then the token, then a literal', () => {
    expect(chartColor('alert', 2)).toBe('var(--pf-chart-3, var(--chart-alert-3, #f44336))');
  });

  it('repeats fixed-meaning palettes', () => {
    expect(chartColor('events', 3)).toBe(chartColor('events', 0));
    expect(chartColor('status', 6)).toBe(chartColor('status', 1));
  });

  it('spreads fewer series over the sequential range', () => {
    expect(chartColor('sequential', 0, 3)).toContain('--chart-sequential-1,');
    expect(chartColor('sequential', 1, 3)).toContain('--chart-sequential-5,');
    expect(chartColor('sequential', 2, 3)).toContain('--chart-sequential-9,');
  });

  it('tones categorical colours past ten, with no repeat in thirty', () => {
    const colours = Array.from({ length: 30 }, (_, i) => chartColor('categorical', i, 30));
    expect(new Set(colours).size).toBe(30);
    expect(colours[10]).toMatch(/^color-mix\(in oklab, var\(--pf-chart-1, var\(--chart-categorical-1,/);
  });

  it('treats an unknown palette as categorical', () => {
    expect(chartColor('nope' as never, 0)).toContain('--chart-categorical-1,');
  });
});
