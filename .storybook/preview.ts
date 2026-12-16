import type { Preview } from '@storybook/web-components-vite';
import { withActions } from 'storybook/actions/decorator';
import { themes } from '../utils/themes/registry';
import { getThemeCssText } from '../utils/styleUtils';
import './preview.css';

// The library's pre-upgrade and CSS-only components, as the site imports them in `_app`.
const sheets = import.meta.glob('../elements/components/*.css', { eager: true });
void sheets;

/** Every theme the site ships, by key (the site's own theme comes from the CMS). */
const THEMES = Object.keys(themes) as (keyof typeof themes)[];
type ThemeName = (typeof THEMES)[number];

/** Writes the theme's CSS variables on :root, as the site does on the server. */
function applyTheme(name: ThemeName): void {
  let style = document.getElementById('pf-theme') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'pf-theme';
    document.head.append(style);
  }
  style.textContent = getThemeCssText(themes[name].data);
  // Native controls (date fields, scrollbars) follow the theme's background: dark or light.
  const bg = String((themes[name].data as { bodyBackgroundColor?: string }).bodyBackgroundColor ?? '#ffffff');
  document.documentElement.style.colorScheme = isDark(bg) ? 'dark' : 'light';
}

/** Whether a hex colour is dark (relative luminance under a half). */
function isDark(hex: string): boolean {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'The site theme the components read',
      toolbar: { title: 'Theme', icon: 'paintbrush', items: THEMES, dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  // Each story's `parameters.actions.handles` lists the events logged in the Actions panel.
  decorators: [
    withActions,
    (story, context) => {
      applyTheme(THEMES.includes(context.globals.theme) ? (context.globals.theme as ThemeName) : 'light');
      return story();
    },
  ],
  parameters: {
    controls: { expanded: true },
    layout: 'padded',
  },
};

export default preview;
