/**
 * Chart series colours from the chart palette tokens (`--chart-<palette>-<n>` in `tokens.css`).
 * Each colour is a CSS value: the page's `--pf-chart-<n>` if set, then the palette token, then a
 * literal, so a chart still has colours on a page without the tokens.
 *
 * - `categorical` (default): distinct hues for unrelated series. Past its ten colours it walks the hues
 *   and the tone together (base, deep, pale), so no two series share a colour until all thirty are
 *   used; each further lap pushes the tones further apart.
 * - `sequential`: light to dark steps of one hue, for ordered values. Fewer series than steps are
 *   spread across the whole range.
 * - `events`: critical, warning, healthy.
 * - `alert`: healthy, warning, critical, unknown.
 * - `status`: online, warning, offline, unknown, provisioning.
 * Every palette but `categorical` encodes fixed meanings, so it repeats rather than inventing colours.
 */
export type ChartPalette = 'categorical' | 'sequential' | 'events' | 'alert' | 'status';

export const CHART_PALETTES: readonly ChartPalette[] = ['categorical', 'sequential', 'events', 'alert', 'status'];

/** The literal behind each token, used where `tokens.css` isn't loaded. Categorical keeps the theme's accent first. */
const FALLBACKS: Record<ChartPalette, readonly string[]> = {
  categorical: [
    'var(--token-state-active-accent, var(--accent-pri, #2563eb))',
    '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#64748b',
  ],
  sequential: ['#bbdefb', '#90caf9', '#64b5f6', '#42a5f5', '#2196f3', '#1e88e5', '#1976d2', '#1565c0', '#0d47a1'],
  events: ['#f44336', '#fec514', '#a0de1e'],
  alert: ['#a0de1e', '#ffc107', '#f44336', '#9e9e9e'],
  status: ['#a0de1e', '#ffc107', '#f44336', '#dfdfdf', '#2196f3'],
};

/** How many colours a palette has. */
export const paletteSize = (palette: ChartPalette): number => FALLBACKS[palette].length;

const base = (palette: ChartPalette, slot: number): string =>
  `var(--pf-chart-${slot + 1}, var(--chart-${palette}-${slot + 1}, ${FALLBACKS[palette][slot]}))`;

/** The colour of series (or slice) `index` of `count`, from `palette`. */
export function chartColor(palette: ChartPalette, index: number, count = 1): string {
  const p: ChartPalette = palette in FALLBACKS ? palette : 'categorical';
  const size = paletteSize(p);
  if (p === 'sequential') {
    // Spread fewer series across the whole range (light to dark).
    const slot = count > 1 && count <= size ? Math.round((index * (size - 1)) / (count - 1)) : index % size;
    return base(p, slot);
  }
  if (p !== 'categorical' || index < size) return base(p, index % size);
  const pass = Math.floor(index / size);
  const slot = index % size;
  const tone = (pass + slot) % 3;
  const lap = Math.floor(pass / 3);
  const colour = base(p, slot);
  if (tone === 0) return `color-mix(in oklab, ${colour}, black ${Math.min(20 * lap, 60)}%)`;
  const strength = Math.round(((lap + 1) / (lap + 1.6)) * 60);
  return `color-mix(in oklab, ${colour}, ${tone === 1 ? 'black' : 'white'} ${strength}%)`;
}
