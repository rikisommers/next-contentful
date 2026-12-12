/**
 * Hero layout presets: where the title and subtitle sit on the hero's 12 x 12 grid at each
 * breakpoint, and how they align. Choosing one in the theme editor sets every key below; the
 * positions can then be fine-tuned per breakpoint. Positions are "row-col", 0-based.
 */
import type { ThemeValue } from './default-theme';

type Breakpoint = 'Sm' | 'Md' | 'Lg' | 'Xl';
const BREAKPOINTS: Breakpoint[] = ['Sm', 'Md', 'Lg', 'Xl'];

interface Placement {
  /** "row-col", 0-based. */
  at: string;
  cols: number;
  rows?: number;
}

/** One element's placement at each breakpoint (a single value applies to all of them). */
type PerBreakpoint = Placement | Record<Breakpoint, Placement>;

const place = (prefix: 'heroText' | 'heroSubText', placement: PerBreakpoint): Record<string, ThemeValue> => {
  const out: Record<string, ThemeValue> = {};
  for (const bp of BREAKPOINTS) {
    const p = 'at' in placement ? placement : placement[bp];
    out[`${prefix}Position${bp}`] = p.at;
    out[`${prefix}ColSpan${bp}`] = p.cols;
    out[`${prefix}RowSpan${bp}`] = p.rows ?? 1;
  }
  return out;
};

export interface HeroLayoutPreset {
  label: string;
  values: Record<string, ThemeValue>;
}

export const HERO_LAYOUTS: Record<string, HeroLayoutPreset> = {
  middleLeft: {
    label: 'Middle left',
    values: {
      ...place('heroText', { Sm: { at: '5-0', cols: 12 }, Md: { at: '5-0', cols: 10 }, Lg: { at: '5-0', cols: 7 }, Xl: { at: '5-0', cols: 6 } }),
      ...place('heroSubText', { Sm: { at: '8-0', cols: 12 }, Md: { at: '8-0', cols: 8 }, Lg: { at: '8-0', cols: 5 }, Xl: { at: '8-0', cols: 4 } }),
      heroTextAlign: 'left',
      heroSubTextAlign: 'left',
    },
  },
  bottomLeft: {
    label: 'Bottom left',
    values: {
      ...place('heroText', { Sm: { at: '7-0', cols: 12, rows: 3 }, Md: { at: '7-0', cols: 10, rows: 3 }, Lg: { at: '7-0', cols: 7, rows: 3 }, Xl: { at: '7-0', cols: 6, rows: 3 } }),
      ...place('heroSubText', { Sm: { at: '10-0', cols: 12 }, Md: { at: '10-0', cols: 8 }, Lg: { at: '10-0', cols: 5 }, Xl: { at: '10-0', cols: 4 } }),
      heroTextAlign: 'left',
      heroSubTextAlign: 'left',
    },
  },
  centred: {
    label: 'Centred',
    values: {
      ...place('heroText', { Sm: { at: '4-0', cols: 12 }, Md: { at: '4-1', cols: 10 }, Lg: { at: '4-2', cols: 8 }, Xl: { at: '4-3', cols: 6 } }),
      ...place('heroSubText', { Sm: { at: '7-0', cols: 12 }, Md: { at: '7-2', cols: 8 }, Lg: { at: '7-3', cols: 6 }, Xl: { at: '7-4', cols: 4 } }),
      heroTextAlign: 'center',
      heroSubTextAlign: 'center',
    },
  },
  bottomSplit: {
    label: 'Bottom split',
    values: {
      // Phones and tablets stack; from lg the subtitle sits to the right of the title.
      ...place('heroText', { Sm: { at: '7-0', cols: 12, rows: 3 }, Md: { at: '7-0', cols: 10, rows: 3 }, Lg: { at: '8-0', cols: 7, rows: 3 }, Xl: { at: '8-0', cols: 7, rows: 3 } }),
      ...place('heroSubText', { Sm: { at: '10-0', cols: 12 }, Md: { at: '10-0', cols: 8 }, Lg: { at: '9-8', cols: 4 }, Xl: { at: '9-8', cols: 4 } }),
      heroTextAlign: 'left',
      heroSubTextAlign: 'left',
    },
  },
};

/** The theme values a preset sets, or null for an unknown name. */
export function heroLayoutValues(name: unknown): Record<string, ThemeValue> | null {
  return typeof name === 'string' && name in HERO_LAYOUTS ? HERO_LAYOUTS[name].values : null;
}

/** A hero element's cells: start (0-based) and spans. */
export interface HeroArea {
  row: number;
  col: number;
  colSpan: number;
  rowSpan: number;
}

const areasOverlap = (a: HeroArea, b: HeroArea) =>
  a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan && a.col < b.col + b.colSpan && b.col < a.col + a.colSpan;

/**
 * The row the subtitle starts on (0-based): where the theme put it, or, when that would overlap the
 * title's cells, the row after the title. The grid's rows grow with their content, so the title can
 * wrap onto more lines and push the subtitle down, but two elements placed in the same cells would
 * still be drawn on top of each other.
 */
export function heroSubtextRow(title: HeroArea, subtitle: HeroArea): number {
  return areasOverlap(title, subtitle) ? title.row + title.rowSpan : subtitle.row;
}

/** A theme's span value as a number of cells ("auto" and missing values count as one). */
export const spanCount = (value: unknown, fallback = 1): number => {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
};
