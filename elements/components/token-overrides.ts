/**
 * Token overrides for the token editor: values changed from the catalogue, per scheme, written as a
 * stylesheet or as W3C Design Tokens (DTCG) JSON, and read back. Plain data, no DOM.
 * @module elements/components/token-overrides
 */
import { getToken, type TokenType } from './tokens';

export type TokenScheme = 'light' | 'dark';

/** Changed values by scheme, keyed by token name. */
export interface TokenOverrides {
  light: Record<string, string>;
  dark: Record<string, string>;
}

export const emptyOverrides = (): TokenOverrides => ({ light: {}, dark: {} });

export const overrideCount = (overrides: TokenOverrides): number =>
  Object.keys(overrides.light).length + Object.keys(overrides.dark).length;

/** A token's value in a scheme before any override: dark falls back to light. */
export function defaultValue(name: string, scheme: TokenScheme): string {
  const token = getToken(name);
  if (!token) return '';
  return scheme === 'dark' ? (token.dark ?? token.light) : token.light;
}

/** The overrides as CSS: `:root` for light, `[data-theme='dark']` for dark (placed after tokens.css, they win). */
export function overridesCss(overrides: TokenOverrides): string {
  const block = (selector: string, values: Record<string, string>) => {
    const lines = Object.entries(values).map(([name, value]) => `  ${name}: ${value};`);
    return lines.length ? `${selector} {\n${lines.join('\n')}\n}\n` : '';
  };
  return block(':root', overrides.light) + block("[data-theme='dark']", overrides.dark);
}

const DTCG_TYPES: Partial<Record<TokenType, string>> = {
  color: 'color',
  dimension: 'dimension',
  fontFamily: 'fontFamily',
  fontWeight: 'fontWeight',
  number: 'number',
  shadow: 'shadow',
  transition: 'transition',
};

/** A DTCG value: `var(--name)` becomes the alias `{name}`. */
const toDtcg = (value: string): string => value.replace(/^var\((--[\w-]+)\)$/, (_, name: string) => `{${name.slice(2)}}`);
const fromDtcg = (value: string): string => value.replace(/^\{([\w-]+)\}$/, (_, name: string) => `var(--${name})`);

/** The overrides as DTCG JSON: a group per scheme, a token per name (without its leading dashes). */
export function overridesJson(overrides: TokenOverrides): string {
  const out: Record<string, Record<string, { $value: string; $type?: string }>> = {};
  for (const scheme of ['light', 'dark'] as const) {
    const entries = Object.entries(overrides[scheme]);
    if (!entries.length) continue;
    out[scheme] = {};
    for (const [name, value] of entries) {
      const type = DTCG_TYPES[getToken(name)?.type ?? 'other'];
      out[scheme][name.slice(2)] = type ? { $value: toDtcg(value), $type: type } : { $value: toDtcg(value) };
    }
  }
  return `${JSON.stringify(out, null, 2)}\n`;
}

/**
 * Reads overrides from DTCG JSON (as written by `overridesJson`) or the plain `{ light, dark }` shape.
 * Unknown tokens are left out and reported.
 */
export function parseOverrides(text: string): { overrides: TokenOverrides; unknown: string[] } {
  const data: unknown = JSON.parse(text);
  if (!data || typeof data !== 'object') throw new Error('Expected a JSON object');
  const overrides = emptyOverrides();
  const unknown: string[] = [];
  for (const scheme of ['light', 'dark'] as const) {
    const group = (data as Record<string, unknown>)[scheme];
    if (!group || typeof group !== 'object') continue;
    for (const [key, entry] of Object.entries(group as Record<string, unknown>)) {
      const name = key.startsWith('--') ? key : `--${key}`;
      const raw = entry && typeof entry === 'object' ? (entry as { $value?: unknown }).$value : entry;
      if (typeof raw !== 'string') continue;
      if (!getToken(name)) {
        unknown.push(name);
        continue;
      }
      overrides[scheme][name] = fromDtcg(raw);
    }
  }
  return { overrides, unknown };
}

/** Relative luminance of an sRGB colour (0–255 channels). */
function luminance([r, g, b]: number[]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Channels (0–255) and alpha from a computed colour: `rgb()`, `rgba()` or `color(srgb …)`. */
export function parseComputedColor(value: string): { rgb: number[]; alpha: number } | null {
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(value.trim());
  if (rgb) {
    const a = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
    return { rgb: [rgb[1], rgb[2], rgb[3]].map(Number), alpha: a };
  }
  const srgb = /^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(value.trim());
  if (srgb) {
    const a = srgb[4] === undefined ? 1 : srgb[4].endsWith('%') ? parseFloat(srgb[4]) / 100 : parseFloat(srgb[4]);
    return { rgb: [srgb[1], srgb[2], srgb[3]].map((c) => Math.round(Math.min(1, Math.max(0, Number(c))) * 255)), alpha: a };
  }
  return null;
}

/** The WCAG contrast ratio of two opaque colours. */
export function contrastRatio(a: number[], b: number[]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `#rrggbb` for channels, for a colour input. */
export const toHex = (rgb: number[]): string => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

/** Text and background pairs the editor checks, as [label, text token, background token]. */
export const CONTRAST_PAIRS: readonly [string, string, string][] = [
  ['Text on the background', '--token-text-foreground', '--token-surface-background'],
  ['Muted text on the background', '--token-text-muted', '--token-surface-background'],
  ['Text on a card', '--token-text-foreground', '--token-card-background'],
  ['Input text', '--token-input-color', '--token-input-background'],
  ['Primary button', '--token-button-foreground-inv', '--token-button-primary-background'],
  ['Destructive button', '--token-button-foreground-inv', '--token-button-destructive-background'],
  ['Brand', '--token-color-brand-primary-foreground', '--token-color-brand-primary'],
  ['Success message', '--token-feedback-success-foreground', '--token-feedback-success-background'],
  ['Warning message', '--token-feedback-warning-foreground', '--token-feedback-warning-background'],
  ['Error message', '--token-feedback-error-foreground', '--token-feedback-error-background'],
  ['Info message', '--token-feedback-info-foreground', '--token-feedback-info-background'],
  ['Active state', '--token-state-active-foreground', '--token-state-active-background'],
];
