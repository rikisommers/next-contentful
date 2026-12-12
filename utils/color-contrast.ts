/**
 * WCAG contrast for theme colours (hex), and picking a readable text colour for a background.
 * Framework-free: used by getThemeCssVars for derived text colours, and by the theme tests.
 */

/** [r, g, b] 0-255 from #rgb or #rrggbb, or null for anything else. */
export function parseHex(color: unknown): [number, number, number] | null {
  if (typeof color !== 'string') return null;
  const m = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

const luminance = ([r, g, b]: [number, number, number]): number => {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** The WCAG contrast ratio of two hex colours (1-21), or null if either isn't hex. */
export function contrastRatio(a: unknown, b: unknown): number | null {
  const x = parseHex(a);
  const y = parseHex(b);
  if (!x || !y) return null;
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

/** The colour `t` (0-1) of the way from hex `a` to hex `b`, or `b` if either isn't hex. */
export function mixHex(a: unknown, b: unknown, t = 0.5): string {
  const x = parseHex(a);
  const y = parseHex(b);
  if (!x || !y) return String(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The first candidate that reaches `min` contrast against every background, else whichever of
 * the candidates, black and white is most readable against the worst of them.
 */
export function readableOn(backgrounds: unknown[], candidates: unknown[], min = 4.5): string {
  const worst = (color: unknown) => Math.min(...backgrounds.map((bg) => contrastRatio(color, bg) ?? 0));
  const hex = candidates.filter((c): c is string => parseHex(c) !== null);
  const good = hex.find((c) => worst(c) >= min);
  if (good) return good;
  return [...hex, '#000000', '#ffffff'].reduce((best, c) => (worst(c) > worst(best) ? c : best));
}
