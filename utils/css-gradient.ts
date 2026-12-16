/**
 * The hero's CSS gradient background, built from the theme: type (linear, radial, conic), angle,
 * position, start and end colours, extra colour stops between them, and the spread (where the end
 * colour is reached). Framework-free so the editor preview and the site build the same string.
 */

/** A colour stop between the start and end colours; `at` is a percentage of the gradient. */
export interface GradientStop {
  color: string;
  at: number;
}

/** The default angle: top to bottom. */
export const DEFAULT_GRADIENT_ANGLE = 180;
/** The default spread: the end colour is reached 62% of the way, as before stops existed. */
export const DEFAULT_GRADIENT_SPREAD = 62;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const num = (value: unknown, fallback: number): number => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

/** The theme's stops, cleaned: valid colours only, positions as numbers, in order. */
export function gradientStops(value: unknown): GradientStop[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is { color: string; at?: unknown } => !!s && typeof s === 'object' && typeof (s as GradientStop).color === 'string' && (s as GradientStop).color.trim() !== '')
    .map((s) => ({ color: s.color.trim(), at: clamp(num(s.at, 50), 0, 100) }))
    .sort((a, b) => a.at - b.at);
}

/** `start 0%, …stops, end spread%, end 100%`, with every stop kept inside the spread. */
export function gradientColorList(start: string, end: string, stops: GradientStop[], spread: number): string {
  const reach = clamp(spread, 1, 100);
  const parts = [`${start} 0%`];
  for (const stop of stops) parts.push(`${stop.color} ${Math.round(Math.min(stop.at, reach) * 10) / 10}%`);
  parts.push(`${end} ${reach}%`);
  if (reach < 100) parts.push(`${end} 100%`);
  return parts.join(', ');
}

/** The CSS `background` for the theme's gradient settings. */
export function cssGradient(data: Record<string, unknown>): string {
  const angle = `${num(data.heroCssGradientAngle, DEFAULT_GRADIENT_ANGLE)}deg`;
  const position = data.heroCssGradientRadialPosition as { x?: unknown; y?: unknown } | null | undefined;
  const at = position && typeof position === 'object' && position.x !== undefined && position.y !== undefined
    ? `${num(position.x, 50)}% ${num(position.y, 50)}%`
    : '50% 50%';
  const start = (data.gradStart as string | undefined) || '#f9f9f9';
  const end = (data.gradStop as string | undefined) || '#1B1B1B';
  const colors = gradientColorList(start, end, gradientStops(data.heroCssGradientStops), num(data.heroCssGradientSpread, DEFAULT_GRADIENT_SPREAD));

  switch (data.heroCssGradient) {
    case 'linear':
      return `linear-gradient(${angle}, ${colors})`;
    case 'conic':
      return `conic-gradient(from ${angle} at ${at}, ${colors})`;
    case 'radial':
      return `radial-gradient(ellipse at ${at}, ${colors})`;
    default:
      return `radial-gradient(ellipse at center, ${colors})`;
  }
}
