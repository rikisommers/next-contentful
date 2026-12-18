import type { Preview } from '@storybook/web-components-vite';
import { withActions } from 'storybook/actions/decorator';
import '../elements/components/pf-token-editor';
import { registerLocale } from '../elements/components/i18n';
import { ja } from '../elements/components/messages-ja';
import './preview.css';

// The library's CSS: the design tokens (tokens.css), the pre-upgrade styles and the CSS-only components.
const sheets = import.meta.glob('../elements/components/*.css', { eager: true });
void sheets;

const root = document.documentElement;

registerLocale('ja', ja);

/** Light or dark, as the token editor sets it: `data-theme` on the root. */
function applyScheme(scheme: string): void {
  if (scheme === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
}

/** The input density: a class on the root (large is the default). */
function applyDensity(density: string): void {
  root.classList.remove('density-sm', 'density-md');
  if (density === 'sm' || density === 'md') root.classList.add(`density-${density}`);
}

/** The components' language: `lang` on the root; the elements re-render when it changes. */
function applyLocale(locale: string): void {
  root.lang = locale;
}

/** The token editor in a panel at the side of the preview, so every story can be tried with changed tokens. */
function showEditor(on: boolean): void {
  let panel = document.getElementById('sb-tokens');
  if (!on) {
    panel?.remove();
    document.body.classList.remove('sb--tokens');
    return;
  }
  if (!panel) {
    panel = document.createElement('aside');
    panel.id = 'sb-tokens';
    panel.setAttribute('aria-label', 'Token editor');
    panel.innerHTML = '<pf-token-editor></pf-token-editor>';
    document.body.append(panel);
  }
  document.body.classList.add('sb--tokens');
}

const preview: Preview = {
  globalTypes: {
    scheme: {
      description: 'Light or dark tokens',
      toolbar: { title: 'Scheme', icon: 'mirror', items: ['light', 'dark'], dynamicTitle: true },
    },
    density: {
      description: 'Input density',
      toolbar: { title: 'Density', icon: 'component', items: ['lg', 'md', 'sm'], dynamicTitle: true },
    },
    locale: {
      description: 'The components\' built-in text (labels, messages) and date and number formats',
      toolbar: { title: 'Language', icon: 'globe', items: [{ value: 'en', title: 'English' }, { value: 'ja', title: '日本語' }], dynamicTitle: true },
    },
    tokens: {
      description: 'Show the token editor beside the story',
      toolbar: { title: 'Token editor', icon: 'paintbrush', items: ['off', 'on'], dynamicTitle: true },
    },
  },
  initialGlobals: { scheme: 'light', density: 'lg', locale: 'en', tokens: 'off' },
  // Each story's `parameters.actions.handles` lists the events logged in the Actions panel.
  decorators: [
    withActions,
    (story, context) => {
      applyScheme(String(context.globals.scheme));
      applyDensity(String(context.globals.density));
      applyLocale(String(context.globals.locale));
      showEditor(context.globals.tokens === 'on');
      return story();
    },
  ],
  parameters: {
    controls: { expanded: true },
    layout: 'padded',
  },
};

export default preview;
