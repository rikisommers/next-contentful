/**
 * The font registry: every font a theme can use, in one place. The theme editor's options, the
 * `@font-face` rules and the CSS variable values are all generated from it.
 *
 * A theme stores a font as its key here (`fontFamilyPrimary: 'oswald'`) or as a plain CSS font stack
 * (the defaults use system stacks). Only the active theme's faces are written into the page, with
 * their main file preloaded (components/context/themeContext.tsx); the files are in public/fonts.
 *
 * Each font also gets a metric-matched fallback face (`'oswald fallback'`): a local system font
 * scaled with `size-adjust` and the ascent, descent and line-gap overrides so it takes the same space
 * as the web font, and the text doesn't shift when the font arrives. The overrides are generated from
 * the font files into font-metrics.ts by `yarn fonts:metrics`.
 * @module utils/themes/fonts
 */

import { FONT_METRICS } from './font-metrics';

/** Always-available font stacks, so text is readable before (or without) any custom font. */
export const SYSTEM_SANS =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const SYSTEM_SERIF = "ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif";
export const SYSTEM_MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

export type FontCategory = 'sans' | 'serif' | 'mono';

/**
 * How the files may be used. `ofl`: SIL Open Font License (free, OFL.txt sits beside the files).
 * `open`: another open licence, such as Apache or MIT (LICENSE.txt beside the files). `trial`: a trial
 * version, usually not licensed for a public site. `unknown`: not recorded.
 */
export type FontLicense = 'ofl' | 'open' | 'trial' | 'unknown';

export interface FontFaceDef {
  /**
   * Files under public/fonts (styles/fonts/trial for trial fonts, which aren't deployed), best
   * format first (woff2, then woff).
   */
  files: string[];
  /** A CSS font-weight: one weight, or a range for a variable font ('200 700'). */
  weight: string;
  style?: 'normal' | 'italic';
}

export interface FontDef {
  label: string;
  category: FontCategory;
  license: FontLicense;
  faces: FontFaceDef[];
}

const FALLBACKS: Record<FontCategory, string> = { sans: SYSTEM_SANS, serif: SYSTEM_SERIF, mono: SYSTEM_MONO };

/**
 * The local font a fallback face scales, per category (their metrics are in
 * scripts/lib/font-metrics.mjs). Where it isn't installed the face is skipped and the stack follows.
 */
const FALLBACK_LOCAL: Record<FontCategory, string> = {
  sans: "local('Arial'),local('ArialMT')",
  serif: "local('Times New Roman'),local('TimesNewRomanPSMT')",
  mono: "local('Courier New'),local('CourierNewPSMT')",
};

/** Keyed by the name a theme stores; the key is also the CSS family name. */
export const FONTS = {
  roobertRegular: { label: 'Roobert', category: 'sans', license: 'unknown', faces: [{ files: ['Roobert-Regular.woff2', 'Roobert-Regular.woff'], weight: '400' }] },
  interphase: { label: 'Interphases Pro (trial, dev only)', category: 'sans', license: 'trial', faces: [{ files: ['interphase/TTInterphasesProTrlVariable.woff2', 'interphase/TTInterphasesProTrlVariable.woff'], weight: '400' }] },
  tron: { label: 'Tronica Mono', category: 'mono', license: 'unknown', faces: [{ files: ['TronicaMono-Regular.woff2', 'TronicaMono-Regular.woff'], weight: '400' }] },
  mono: { label: 'Aeonik Mono Light', category: 'mono', license: 'unknown', faces: [{ files: ['AeonikMono-Light.woff2', 'AeonikMono-Light.woff'], weight: '300' }] },
  aeonikMono: { label: 'Aeonik Mono Regular', category: 'mono', license: 'unknown', faces: [{ files: ['AeonikMono-Regular.woff2', 'AeonikMono-Regular.woff'], weight: '400' }] },
  aonMono: { label: 'Aeonik Mono Medium', category: 'mono', license: 'unknown', faces: [{ files: ['AeonikMono-Medium.woff2', 'AeonikMono-Medium.woff'], weight: '500' }] },
  aonThin: { label: 'Aeonik Mono Thin', category: 'mono', license: 'unknown', faces: [{ files: ['AeonikMono-Thin.woff2', 'AeonikMono-Thin.woff'], weight: '100' }] },
  aonPro: { label: 'Aeonik Pro Light', category: 'sans', license: 'unknown', faces: [{ files: ['AeonikPro-Light.woff2', 'AeonikPro-Light.woff'], weight: '300' }] },
  aonBold: { label: 'Aeonik Bold', category: 'sans', license: 'unknown', faces: [{ files: ['Aeonik-Bold.woff2'], weight: '600' }] },
  aonRegular: { label: 'Aeonik Regular', category: 'sans', license: 'unknown', faces: [{ files: ['Aeonik-Regular.woff2'], weight: '300', style: 'italic' }] },
  milling: { label: 'Milling Duplex (trial, dev only)', category: 'sans', license: 'trial', faces: [{ files: ['MillingTrial-Duplex1mm.woff2'], weight: '400' }] },
  jetBrains: { label: 'JetBrains Mono', category: 'mono', license: 'ofl', faces: [{ files: ['jetbrains-mono/JetBrainsMono-Regular.woff2', 'jetbrains-mono/JetBrainsMono-Regular.woff'], weight: '400' }] },
  itcGaramonLightNarrow: { label: 'ITC Garamond Light Narrow', category: 'serif', license: 'unknown', faces: [{ files: ['ITCGaramondStd-LtNarrow.woff'], weight: '300' }] },
  brett: { label: 'Brett (trial, dev only)', category: 'sans', license: 'trial', faces: [{ files: ['BrettTrial-Regular.woff2'], weight: '300' }] },
  oswald: { label: 'Oswald', category: 'sans', license: 'ofl', faces: [{ files: ['oswald/oswald-latin-wght-normal.woff2'], weight: '200 700' }] },
  crimsonPro: {
    label: 'Crimson Pro',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['crimson-pro/crimson-pro-latin-wght-normal.woff2'], weight: '200 900' },
      { files: ['crimson-pro/crimson-pro-latin-wght-italic.woff2'], weight: '200 900', style: 'italic' },
    ],
  },
  inter: {
    label: 'Inter',
    category: 'sans',
    license: 'ofl',
    faces: [
      { files: ['inter/inter-latin-wght-normal.woff2'], weight: '100 900' },
      { files: ['inter/inter-latin-wght-italic.woff2'], weight: '100 900', style: 'italic' },
    ],
  },
  spaceGrotesk: { label: 'Space Grotesk', category: 'sans', license: 'ofl', faces: [{ files: ['space-grotesk/space-grotesk-latin-wght-normal.woff2'], weight: '300 700' }] },
  ibmPlexSans: {
    label: 'IBM Plex Sans',
    category: 'sans',
    license: 'ofl',
    faces: [
      { files: ['ibm-plex-sans/ibm-plex-sans-latin-wght-normal.woff2'], weight: '100 700' },
      { files: ['ibm-plex-sans/ibm-plex-sans-latin-wght-italic.woff2'], weight: '100 700', style: 'italic' },
    ],
  },
  ibmPlexSerif: {
    label: 'IBM Plex Serif',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['ibm-plex-serif/ibm-plex-serif-latin-400-normal.woff2'], weight: '400' },
      { files: ['ibm-plex-serif/ibm-plex-serif-latin-400-italic.woff2'], weight: '400', style: 'italic' },
      { files: ['ibm-plex-serif/ibm-plex-serif-latin-700-normal.woff2'], weight: '700' },
      { files: ['ibm-plex-serif/ibm-plex-serif-latin-700-italic.woff2'], weight: '700', style: 'italic' },
    ],
  },
  ibmPlexMono: {
    label: 'IBM Plex Mono',
    category: 'mono',
    license: 'ofl',
    faces: [
      { files: ['ibm-plex-mono/ibm-plex-mono-latin-400-normal.woff2'], weight: '400' },
      { files: ['ibm-plex-mono/ibm-plex-mono-latin-400-italic.woff2'], weight: '400', style: 'italic' },
      { files: ['ibm-plex-mono/ibm-plex-mono-latin-700-normal.woff2'], weight: '700' },
      { files: ['ibm-plex-mono/ibm-plex-mono-latin-700-italic.woff2'], weight: '700', style: 'italic' },
    ],
  },
  sourceSerif4: {
    label: 'Source Serif 4',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['source-serif-4/source-serif-4-latin-wght-normal.woff2'], weight: '200 900' },
      { files: ['source-serif-4/source-serif-4-latin-wght-italic.woff2'], weight: '200 900', style: 'italic' },
    ],
  },
  fraunces: {
    label: 'Fraunces',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['fraunces/fraunces-latin-wght-normal.woff2'], weight: '100 900' },
      { files: ['fraunces/fraunces-latin-wght-italic.woff2'], weight: '100 900', style: 'italic' },
    ],
  },
  playfairDisplay: {
    label: 'Playfair Display',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['playfair-display/playfair-display-latin-wght-normal.woff2'], weight: '400 900' },
      { files: ['playfair-display/playfair-display-latin-wght-italic.woff2'], weight: '400 900', style: 'italic' },
    ],
  },
  archivo: {
    label: 'Archivo',
    category: 'sans',
    license: 'ofl',
    faces: [
      { files: ['archivo/archivo-latin-wght-normal.woff2'], weight: '100 900' },
      { files: ['archivo/archivo-latin-wght-italic.woff2'], weight: '100 900', style: 'italic' },
    ],
  },
  bebasNeue: { label: 'Bebas Neue', category: 'sans', license: 'ofl', faces: [{ files: ['bebas-neue/bebas-neue-latin-400-normal.woff2'], weight: '400' }] },
  dmSerifDisplay: {
    label: 'DM Serif Display',
    category: 'serif',
    license: 'ofl',
    faces: [
      { files: ['dm-serif-display/dm-serif-display-latin-400-normal.woff2'], weight: '400' },
      { files: ['dm-serif-display/dm-serif-display-latin-400-italic.woff2'], weight: '400', style: 'italic' },
    ],
  },
} satisfies Record<string, FontDef>;

export type FontKey = keyof typeof FONTS;

const registry: Record<string, FontDef> = FONTS;

export const isFontKey = (value: unknown): value is FontKey =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(registry, value);

/**
 * Trial fonts work only in development: their licence doesn't cover a public site. Their files
 * live outside public/ (styles/fonts/trial), served by a development-only route, and elsewhere a
 * theme naming one gets its category's fallback stack instead.
 */
export const TRIAL_FONTS_ENABLED = process.env.NODE_ENV === 'development';

/** Whether a registry font may be used here: any font in development, all but trial fonts elsewhere. */
export const isFontAvailable = (key: FontKey, trialEnabled = TRIAL_FONTS_ENABLED): boolean =>
  registry[key].license !== 'trial' || trialEnabled;

const TRIAL_ROUTE = '/api/fonts/trial';

/** A font file's URL: /fonts/… from public/fonts, or the dev route for trial files. */
export const fontUrl = (file: string, key?: FontKey) =>
  key && registry[key].license === 'trial' ? `${TRIAL_ROUTE}/${file}` : `/fonts/${file}`;

/** A font file's path in the project: public/fonts/…, or styles/fonts/trial/… for trial fonts. */
export const fontFilePath = (key: FontKey, file: string) =>
  registry[key].license === 'trial' ? `styles/fonts/trial/${file}` : `public/fonts/${file}`;

/** The editor's options: registry fonts by category, labelled. */
export const fontOptions = (): { value: string; label: string }[] =>
  (['sans', 'serif', 'mono'] as const).flatMap((category) =>
    Object.entries(registry)
      .filter(([, font]) => font.category === category)
      .map(([key, font]) => ({ value: key, label: `${font.label} (${category})` }))
  );

/**
 * The CSS value for a theme's font setting: a registry key becomes the family with a fallback stack
 * for its category; anything else is used as given (a CSS font stack); empty gives `fallback`. A
 * trial font outside development gives its category's fallback stack.
 */
export const fontStack = (
  value: unknown,
  fallback: string = SYSTEM_SANS,
  trialEnabled = TRIAL_FONTS_ENABLED
): string => {
  if (isFontKey(value)) {
    if (!isFontAvailable(value, trialEnabled)) return FALLBACKS[registry[value].category];
    const matched = FONT_METRICS[value] ? `'${fallbackFamily(value)}', ` : '';
    return `'${value}', ${matched}${FALLBACKS[registry[value].category]}`;
  }
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
};

const FORMATS: Record<string, string> = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };

/** The family name of a font's metric-matched fallback face. */
export const fallbackFamily = (key: FontKey) => `${key} fallback`;

/** A font's fallback face: a local system font sized to take the space the font will. */
export const fallbackFaceCss = (key: FontKey): string => {
  const m = FONT_METRICS[key];
  if (!m) return '';
  return `@font-face{font-family:'${fallbackFamily(key)}';src:${FALLBACK_LOCAL[registry[key].category]};size-adjust:${m.sizeAdjust}%;ascent-override:${m.ascent}%;descent-override:${m.descent}%;line-gap-override:${m.lineGap}%}`;
};

/**
 * `@font-face` rules for the given fonts, each with its fallback face (unknown values, such as plain
 * stacks, and trial fonts outside development, are skipped).
 */
export const fontFaceCss = (values: unknown[], trialEnabled = TRIAL_FONTS_ENABLED): string =>
  [...new Set(values.filter(isFontKey))]
    .filter((key) => isFontAvailable(key, trialEnabled))
    .flatMap((key) => [
      ...registry[key].faces.map((face) => {
        const src = face.files
          .map((file) => `url('${fontUrl(file, key)}') format('${FORMATS[file.split('.').pop() ?? ''] ?? 'woff2'}')`)
          .join(',');
        return `@font-face{font-family:'${key}';src:${src};font-weight:${face.weight};font-style:${face.style ?? 'normal'};font-display:swap}`;
      }),
      fallbackFaceCss(key),
    ])
    .join('');

/** The file to preload per font: the first file of its upright face. */
export const fontPreloads = (values: unknown[], trialEnabled = TRIAL_FONTS_ENABLED): string[] =>
  [...new Set(values.filter(isFontKey))]
    .filter((key) => isFontAvailable(key, trialEnabled))
    .map((key) => {
      const faces = registry[key].faces;
      const face = faces.find((f) => (f.style ?? 'normal') === 'normal') ?? faces[0];
      return fontUrl(face.files[0], key);
    });

/** The font settings a theme uses. */
export const themeFonts = (data: Record<string, unknown> | undefined): unknown[] => [
  data?.fontFamilyPrimary,
  data?.fontFamilySecondary,
];
