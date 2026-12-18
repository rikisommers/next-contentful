/**
 * The icon registry `pf-icon` draws from: icons are registered by name, as SVG markup, by the page
 * or app (`registerIcons({ star: '<svg viewBox="0 0 16 16">…</svg>' })`). An icon registered after a
 * `pf-icon` asked for it still arrives: registering announces the name on `window`
 * (`pf-icon-registered`). The markup is trusted: register only icons that ship with the app, never
 * text from users.
 */

export interface IconDefinition {
  viewBox: string;
  /** The SVG's inner markup. */
  body: string;
}

export const ICON_REGISTERED_EVENT = 'pf-icon-registered';

const registry = new Map<string, IconDefinition>();

/** Reads `<svg viewBox="…">…</svg>`, or inner markup alone (a 16-unit box is assumed). */
function parse(svg: string): IconDefinition {
  const match = svg.trim().match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>$/i);
  if (!match) return { viewBox: '0 0 16 16', body: svg };
  const viewBox = match[1].match(/viewBox\s*=\s*["']([^"']+)["']/i)?.[1];
  const width = match[1].match(/\bwidth\s*=\s*["']?([\d.]+)/i)?.[1];
  const height = match[1].match(/\bheight\s*=\s*["']?([\d.]+)/i)?.[1];
  return { viewBox: viewBox ?? (width && height ? `0 0 ${width} ${height}` : '0 0 16 16'), body: match[2] };
}

/** Adds or replaces an icon and tells any `pf-icon` waiting for it. */
export function registerIcon(name: string, icon: string | IconDefinition): void {
  registry.set(name, typeof icon === 'string' ? parse(icon) : icon);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<string>(ICON_REGISTERED_EVENT, { detail: name }));
}

/** Adds several icons: `{ name: svg }`. */
export function registerIcons(icons: Record<string, string | IconDefinition>): void {
  for (const [name, icon] of Object.entries(icons)) registerIcon(name, icon);
}

export function getIcon(name: string): IconDefinition | undefined {
  return registry.get(name);
}

export function iconNames(): string[] {
  return [...registry.keys()];
}

const stroke = (d: string) => `<svg viewBox="0 0 16 16"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * A small set of interface icons, drawn on a 16-unit grid in the text colour. Not registered until
 * the app asks: `registerIcons(BASE_ICONS)`.
 */
export const BASE_ICONS: Record<string, string> = {
  'chevron-down': stroke('m4 6 4 4 4-4'),
  'chevron-up': stroke('m4 10 4-4 4 4'),
  'chevron-left': stroke('m10 4-4 4 4 4'),
  'chevron-right': stroke('m6 4 4 4-4 4'),
  'arrow-left': stroke('M13 8H3m4-4L3 8l4 4'),
  'arrow-right': stroke('M3 8h10M9 4l4 4-4 4'),
  'arrow-up': stroke('M8 13V3M4 7l4-4 4 4'),
  'arrow-down': stroke('M8 3v10m-4-4 4 4 4-4'),
  close: stroke('m4 4 8 8m0-8-8 8'),
  check: stroke('m3 8.5 3 3 7-7'),
  add: stroke('M8 3v10M3 8h10'),
  subtract: stroke('M3 8h10'),
  search: stroke('M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Zm3.5-1.5L14 14'),
  menu: stroke('M2.5 4h11M2.5 8h11m-11 4h11'),
  'overflow-menu': '<svg viewBox="0 0 16 16"><circle cx="8" cy="3.5" r="1.25" fill="currentColor"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/><circle cx="8" cy="12.5" r="1.25" fill="currentColor"/></svg>',
  info: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 7.25V11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="4.75" r="0.9" fill="currentColor"/></svg>',
  warning: '<svg viewBox="0 0 16 16"><path d="M8 2 14.5 13.5h-13Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.5v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11.5" r="0.85" fill="currentColor"/></svg>',
  error: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  settings: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75v2m0 8.5v2M1.75 8h2m8.5 0h2M3.6 3.6 5 5m6 6 1.4 1.4m0-8.8L11 5m-6 6-1.4 1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  'external-link': stroke('M9 3h4v4m0-4L7.5 8.5M11 9.5V13H3V5h3.5'),
  filter: stroke('M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3Z'),
  refresh: stroke('M13 8a5 5 0 1 1-1.5-3.55M13 2.5V5h-2.5'),
  download: stroke('M8 2.5v8m-3.5-3.5L8 10.5 11.5 7M3 13.5h10'),
  edit: stroke('m10.5 2.5 3 3L6 13H3v-3Z'),
  trash: stroke('M3 4.5h10M6.5 4.5v-2h3v2m-5 0 .5 9h6l.5-9'),
};
