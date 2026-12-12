import { describe, it, expect } from 'vitest';
import { themes } from '../../utils/themes/registry';
import { resolveTheme } from '../../utils/themes/config/default-theme';
import { checkColorContrast } from '../../components/utils/accessibility-helper';
import { contrastRatio, mixHex, readableOn } from '../../utils/color-contrast';
import { getThemeCssVars } from '../../utils/styleUtils';

/**
 * WCAG AA for the colour pairs the site draws text with, in every bundled theme:
 * 4.5:1 for body text, 3:1 for large text (headings, the accent words in headings).
 */
const PAIRS: [fg: string, bg: string, min: number, what: string][] = [
  ['textColor', 'bodyBackgroundColor', 4.5, 'text on the page'],
  ['textColor', 'backgroundColor', 4.5, 'text on panels'],
  ['subtextColor', 'bodyBackgroundColor', 4.5, 'subtext on the page'],
  ['headingColor', 'bodyBackgroundColor', 3, 'headings on the page'],
  ['textAccent', 'bodyBackgroundColor', 3, 'accent words in headings'],
  // Tooltips are the page colour on the text colour: the same pair as text on the page.
  // Text on the primary accent and the hero title on a gradient are derived (below).
];

/** Every failing pair, as "theme: what fg/bg ratio < min". */
export function contrastFailures(): string[] {
  const failures: string[] = [];
  for (const [key, theme] of Object.entries(themes)) {
    const data = resolveTheme(theme as never).data;
    for (const [fg, bg, min, what] of PAIRS) {
      const result = checkColorContrast(String(data[fg]), String(data[bg]));
      if (!result) {
        failures.push(`${key}: ${what} (${fg} ${data[fg]} on ${bg} ${data[bg]}) unreadable colour`);
      } else if (result.ratio < min) {
        failures.push(`${key}: ${what} (${fg} ${data[fg]} on ${bg} ${data[bg]}) ${result.ratio.toFixed(2)} < ${min}`);
      }
    }
  }
  return failures;
}

describe('bundled theme contrast', () => {
  it('every text pair meets WCAG AA', () => {
    expect(contrastFailures()).toEqual([]);
  });

  it('text on the primary accent is derived and always readable', () => {
    for (const [key, theme] of Object.entries(themes)) {
      const vars = getThemeCssVars(theme as never);
      expect(contrastRatio(vars['--text-on-accent'], vars['--accent-pri']), key).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the hero title on a CSS gradient reads where it sits: the middle and the end (3:1, large text)', () => {
    for (const [key, theme] of Object.entries(themes)) {
      const data = resolveTheme(theme as never).data;
      const vars = getThemeCssVars({ ...(theme as { data: object }).data, heroBackground: 'cssgradient' } as never);
      const color = vars['--hero-text-color'];
      const worst = Math.min(contrastRatio(color, mixHex(data.gradStart, data.gradStop)) ?? 0, contrastRatio(color, data.gradStop) ?? 0);
      expect(worst, `${key}: ${color} on ${data.gradStart} -> ${data.gradStop}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('readableOn', () => {
  it('takes the first candidate that passes, else the most readable of them, black and white', () => {
    expect(readableOn(['#ffffff'], ['#eeeeee', '#111111'])).toBe('#111111');
    expect(readableOn(['#ffffff'], ['#111111', '#000000'])).toBe('#111111');
    expect(readableOn(['#EF7801'], ['#fafafa', '#f0f0f0'])).toBe('#000000');
    expect(readableOn(['#000000', '#ffffff'], ['#777777'], 3)).toBe('#777777');
    expect(readableOn(['#ffffff'], ['not a colour'])).toBe('#000000');
  });

  it('mixHex blends two colours', () => {
    expect(mixHex('#000000', '#ffffff')).toBe('#808080');
    expect(mixHex('#ff0000', '#0000ff', 0)).toBe('#ff0000');
    expect(mixHex('red', '#0000ff')).toBe('#0000ff');
  });
});
