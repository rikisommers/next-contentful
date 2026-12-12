import { describe, it, expect } from 'vitest';
import { HERO_LAYOUTS, heroLayoutValues } from '../../utils/themes/config/hero-layouts';
import { getThemeCssVars, heroGutter } from '../../utils/styleUtils';
import { DEFAULT_THEME } from '../../utils/themes/config/default-theme';

const BPS = ['Sm', 'Md', 'Lg', 'Xl'];

describe('hero layout presets', () => {
  it('each sets the title and subtitle position, spans and alignment at every breakpoint', () => {
    for (const [name, preset] of Object.entries(HERO_LAYOUTS)) {
      for (const el of ['heroText', 'heroSubText']) {
        for (const bp of BPS) {
          const at = preset.values[`${el}Position${bp}`] as string;
          const cols = preset.values[`${el}ColSpan${bp}`] as number;
          const rows = preset.values[`${el}RowSpan${bp}`] as number;
          expect(at, `${name} ${el}${bp}`).toMatch(/^\d+-\d+$/);
          const [row, col] = at.split('-').map(Number);
          // Stays inside the 12 x 12 grid.
          expect(col + cols, `${name} ${el}${bp} cols`).toBeLessThanOrEqual(12);
          expect(row + rows, `${name} ${el}${bp} rows`).toBeLessThanOrEqual(12);
        }
      }
      expect(preset.values.heroTextAlign).toBeDefined();
      expect(preset.values.heroSubTextAlign).toBeDefined();
    }
  });

  it('the subtitle sits below the title, or beside it', () => {
    for (const [name, preset] of Object.entries(HERO_LAYOUTS)) {
      for (const bp of BPS) {
        const [tRow, tCol] = String(preset.values[`heroTextPosition${bp}`]).split('-').map(Number);
        const [sRow, sCol] = String(preset.values[`heroSubTextPosition${bp}`]).split('-').map(Number);
        const tRows = preset.values[`heroTextRowSpan${bp}`] as number;
        const tCols = preset.values[`heroTextColSpan${bp}`] as number;
        const below = sRow >= tRow + tRows;
        const beside = sCol >= tCol + tCols;
        expect(below || beside, `${name} ${bp}`).toBe(true);
      }
    }
  });

  it('looks a preset up by name', () => {
    expect(heroLayoutValues('centred')?.heroTextAlign).toBe('center');
    expect(heroLayoutValues('nope')).toBeNull();
    expect(heroLayoutValues(undefined)).toBeNull();
  });
});

describe('hero gutter', () => {
  it('clamps the vw value, and 0 means none', () => {
    expect(heroGutter(5)).toBe('clamp(1rem, 5vw, 6rem)');
    expect(heroGutter('2.5')).toBe('clamp(1rem, 2.5vw, 6rem)');
    expect(heroGutter(0)).toBe('0px');
    expect(heroGutter(undefined)).toBe('clamp(1rem, 5vw, 6rem)');
    expect(heroGutter('x')).toBe('clamp(1rem, 5vw, 6rem)');
  });

  it('the default theme has a gutter', () => {
    expect(getThemeCssVars(DEFAULT_THEME)['--hero-text-gutter']).toBe('clamp(1rem, 5vw, 6rem)');
  });
});

describe('fluid type defaults', () => {
  it('headings grow with their level on narrow screens (h1 at least 28px, never shrinking)', () => {
    const vars = getThemeCssVars(DEFAULT_THEME);
    const ratioMin = Number(vars['--font-ratio-min']);
    const ratioMax = Number(vars['--font-ratio-max']);
    expect(ratioMin).toBeGreaterThan(1);
    expect(ratioMax).toBeGreaterThan(1);
    // styles/type.scss: font-size-min 16, h1 is level 6.
    expect(16 * ratioMin ** 6).toBeGreaterThanOrEqual(28);
  });
});
