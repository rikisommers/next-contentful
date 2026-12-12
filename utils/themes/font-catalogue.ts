/**
 * The open-licence font catalogue (Fontsource: Google Fonts and other open-licence families) that the
 * dev theme editor browses. Choosing a font copies its files into the site (scripts/lib/fonts-add.mjs),
 * so pages never request fonts from the catalogue; only the editor's previews do, in development.
 * @module utils/themes/font-catalogue
 */
import type { FontCategory, FontLicense } from './fonts';

export const CATALOGUE_API = 'https://api.fontsource.org/v1/fonts';
export const CATALOGUE_FILES = 'https://cdn.jsdelivr.net/fontsource/fonts';
export const catalogueLicenceUrl = (id: string) => `https://cdn.jsdelivr.net/npm/@fontsource/${id}/LICENSE`;

/** One family in the catalogue list. */
export interface CatalogueFont {
  id: string;
  family: string;
  category: string;
  license: string;
  subsets: string[];
  weights: number[];
  styles: string[];
  variable: boolean;
}

/** A catalogue id is lowercase words joined by hyphens ('space-grotesk'). */
export const isCatalogueId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);

/** The registry key (and CSS family name) for a catalogue id: 'space-grotesk' -> 'spaceGrotesk'. */
export const registryKey = (id: string): string => {
  const key = id.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  return /^\d/.test(key) ? `font${key}` : key;
};

/** The registry category: it picks the fallback stack and the local font a fallback face scales. */
export const registryCategory = (category: string): FontCategory =>
  category === 'monospace' ? 'mono' : category === 'serif' || category === 'slab-serif' ? 'serif' : 'sans';

/** The registry licence: 'ofl' for the SIL Open Font License, 'open' for other open licences. */
export const registryLicense = (license: string): FontLicense => {
  if (/^OFL/i.test(license)) return 'ofl';
  return /^(Apache|MIT|CC0|Unlicense|UFL)/i.test(license) ? 'open' : 'unknown';
};

/** Fonts the site can take: Latin text, an open licence, not an icon font. */
export const isUsable = (font: CatalogueFont): boolean =>
  font.category !== 'icons' && font.subsets.includes('latin') && registryLicense(font.license) !== 'unknown';

/**
 * Usable fonts matching `query`, best first: the whole name, then names starting with it, then a word
 * starting with it, then anywhere in the name ('space' finds Space Grotesk before Monospaced). Ties
 * keep the catalogue's (alphabetical) order. `category` '' for all.
 */
export const searchCatalogue = (fonts: CatalogueFont[], query: string, category = '', limit = 30): CatalogueFont[] => {
  const q = query.trim().toLowerCase();
  const rank = (font: CatalogueFont): number => {
    const name = font.family.toLowerCase();
    if (!q) return 0;
    if (name === q || font.id === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.split(/\s+/).some((word) => word.startsWith(q))) return 2;
    return name.includes(q) || font.id.includes(q) ? 3 : -1;
  };
  return fonts
    .filter((font) => isUsable(font) && (!category || font.category === category))
    .map((font, index) => ({ font, index, rank: rank(font) }))
    .filter((r) => r.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.font);
};

/** A preview file for the editor's list: the regular (or nearest) upright Latin face. */
export const previewUrl = (font: CatalogueFont): string => {
  const weight = [...font.weights].sort((a, b) => Math.abs(a - 400) - Math.abs(b - 400))[0] ?? 400;
  const style = font.styles.includes('normal') ? 'normal' : (font.styles[0] ?? 'normal');
  return `${CATALOGUE_FILES}/${font.id}@latest/latin-${weight}-${style}.woff2`;
};
