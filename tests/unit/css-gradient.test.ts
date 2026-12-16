import { describe, it, expect } from 'vitest';
import { cssGradient, gradientColorList, gradientStops } from '../../utils/css-gradient';
import { nextStop } from '../../utils/theme-editor/gradient-stops';
import { DEFAULT_THEME } from '../../utils/themes/config/default-theme';

describe('cssGradient', () => {
  it('defaults to a vertical linear gradient (top to bottom) reaching the end colour at 62%', () => {
    expect(cssGradient({ heroCssGradient: 'linear', gradStart: '#fff', gradStop: '#000' })).toBe(
      'linear-gradient(180deg, #fff 0%, #000 62%, #000 100%)',
    );
  });

  it('the default theme is vertical', () => {
    expect(Number(DEFAULT_THEME.data.heroCssGradientAngle)).toBe(180);
    expect(DEFAULT_THEME.data.heroCssGradientSpread).toBe(62);
    expect(DEFAULT_THEME.data.heroCssGradientStops).toEqual([]);
  });

  it('keeps a saved angle, as a number or a string', () => {
    expect(cssGradient({ heroCssGradient: 'linear', heroCssGradientAngle: '90', gradStart: '#fff', gradStop: '#000' })).toMatch(/^linear-gradient\(90deg/);
    expect(cssGradient({ heroCssGradient: 'linear', heroCssGradientAngle: 0, gradStart: '#fff', gradStop: '#000' })).toMatch(/^linear-gradient\(0deg/);
  });

  it('puts the stops between start and end, in order, with the spread', () => {
    expect(
      cssGradient({
        heroCssGradient: 'linear',
        gradStart: '#fff',
        gradStop: '#000',
        heroCssGradientSpread: 80,
        heroCssGradientStops: [{ color: '#f00', at: 50 }, { color: '#0f0', at: 20 }],
      }),
    ).toBe('linear-gradient(180deg, #fff 0%, #0f0 20%, #f00 50%, #000 80%, #000 100%)');
  });

  it('radial and conic use the position', () => {
    const data = { gradStart: '#fff', gradStop: '#000', heroCssGradientRadialPosition: { x: 25, y: 75 }, heroCssGradientSpread: 100 };
    expect(cssGradient({ ...data, heroCssGradient: 'radial' })).toBe('radial-gradient(ellipse at 25% 75%, #fff 0%, #000 100%)');
    expect(cssGradient({ ...data, heroCssGradient: 'conic', heroCssGradientAngle: 45 })).toBe('conic-gradient(from 45deg at 25% 75%, #fff 0%, #000 100%)');
  });
});

describe('gradient stops', () => {
  it('drops invalid stops and clamps positions', () => {
    expect(gradientStops([{ color: '#abc', at: 140 }, { color: '' }, null, 'x', { color: '#def', at: '10' }])).toEqual([
      { color: '#def', at: 10 },
      { color: '#abc', at: 100 },
    ]);
    expect(gradientStops(undefined)).toEqual([]);
  });

  it('draws stops past the spread at the spread', () => {
    expect(gradientColorList('#fff', '#000', [{ color: '#f00', at: 90 }], 60)).toBe('#fff 0%, #f00 60%, #000 60%, #000 100%');
  });

  it('adds a new stop halfway between the last one and the spread', () => {
    expect(nextStop([], 62).at).toBe(31);
    expect(nextStop([{ color: '#f00', at: 40 }], 80).at).toBe(60);
    expect(nextStop([{ color: '#f00', at: 90 }], 60).at).toBe(90);
  });
});
