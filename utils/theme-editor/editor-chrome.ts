/**
 * The theme editor's own look, fixed, so editing a theme changes only the site and never the tool
 * editing it. The site's theme sets its CSS variables on `:root`; these override them inside the
 * editor's sidebar panel (`#theme-editor::part(panel)`): its header, resize handle and the editor
 * slotted into it inherit from the panel, while the site sits in the sidebar's separate `inset`
 * part. Development only (imported by the dynamically loaded editor panel).
 * @module utils/theme-editor/editor-chrome
 */

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** A neutral dark tool palette, like browser devtools, distinct from any site theme. */
export const EDITOR_CHROME_VARS: Record<string, string> = {
  // Colours
  '--body-background-color': '#18181b',
  '--background-color': '#18181b',
  '--surface1': '#1f1f23',
  '--surface2': '#2a2a30',
  '--surface3': '#27272a',
  '--nav-bg': '#27272a',
  '--heading-color': '#fafafa',
  '--text-color': '#e4e4e7',
  '--subtext-color': '#a1a1aa',
  '--text-color-inv': '#18181b',
  '--text-on-accent': '#18181b',
  '--text-accent': '#93c5fd',
  '--accent-pri': '#60a5fa',
  '--accent-sec': '#a78bfa',
  // Derived in styles/variables.scss on :root, so they must be declared again here to follow.
  '--button-default-bg': '#27272a',
  '--button-default-text': '#e4e4e7',
  '--button-primary-bg': '#60a5fa',
  '--button-primary-text': '#18181b',
  '--button-secondary-bg': '#a78bfa',
  '--button-secondary-text': '#18181b',
  '--color-theme-primary': '#60a5fa',
  '--color-theme-secondary': '#a78bfa',
  // Fonts: styles/type.scss sets headings and paragraphs from these (with !important).
  '--font-family-primary': SANS,
  '--font-family-secondary': SANS,
  // The theme's sounds are part of the site being edited, not the tool.
  '--audio-enabled': 'false',
};

/** The rule that applies them; `selector` is the editor's sidebar. */
export function editorChromeCss(selector: string, { part = 'panel' }: { part?: string | null } = {}): string {
  const vars = Object.entries(EDITOR_CHROME_VARS)
    .map(([name, value]) => `${name}:${value};`)
    .join('');
  return `${selector}${part ? `::part(${part})` : ''}{${vars}color-scheme:dark;color:var(--text-color);font-family:${SANS};}`;
}
