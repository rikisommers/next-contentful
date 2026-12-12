import { describe, it, expect } from 'vitest';
import { HERO_LAYOUTS, heroLayoutValues, heroSubtextRow, spanCount } from '../../utils/themes/config/hero-layouts';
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

describe('subtitle placement', () => {
  const title = { row: 5, col: 0, colSpan: 6, rowSpan: 1 };

  it('keeps a subtitle that is clear of the title', () => {
    expect(heroSubtextRow(title, { row: 8, col: 0, colSpan: 4, rowSpan: 1 })).toBe(8);
    expect(heroSubtextRow(title, { row: 5, col: 8, colSpan: 4, rowSpan: 1 })).toBe(5);
  });

  it('moves a subtitle on the title cells to the row after the title', () => {
    expect(heroSubtextRow(title, { row: 5, col: 2, colSpan: 4, rowSpan: 1 })).toBe(6);
    expect(heroSubtextRow({ ...title, rowSpan: 3 }, { row: 6, col: 0, colSpan: 12, rowSpan: 1 })).toBe(8);
  });

  it('writes the moved row into the CSS variables', () => {
    const vars = getThemeCssVars({
      name: 'x',
      data: { heroTextPositionLg: '5-0', heroTextColSpanLg: 7, heroTextRowSpanLg: 2, heroSubTextPositionLg: '6-0', heroSubTextColSpanLg: 5 },
    });
    expect(vars['--hero-subtext-row-start-lg']).toBe('8'); // row 7 (0-based), 1-based for CSS
  });

  it('counts spans', () => {
    expect(spanCount(3)).toBe(3);
    expect(spanCount('2')).toBe(2);
    expect(spanCount('auto')).toBe(1);
    expect(spanCount(undefined, 4)).toBe(4);
  });
});
