/**
 * The example app's shell, shared by every page: registers the library, loads its CSS, applies a
 * theme, draws the group navigation and logs the components' `pf-*` events.
 */
import { registerIcons, BASE_ICONS } from '../../../elements/components/index';
import { themes } from '../../../utils/themes/registry';
import { getThemeCssText } from '../../../utils/styleUtils';
import './app.css';

registerIcons(BASE_ICONS);

// The CSS-only components and the elements' pre-upgrade styles, as a page would link them.
import.meta.glob('../../../elements/components/*.css', { eager: true });

export const GROUPS = [
  ['forms', 'Forms and actions'],
  ['navigation', 'Navigation'],
  ['overlays', 'Overlays'],
  ['data', 'Data'],
  ['feedback', 'Feedback'],
  ['layout', 'Layout'],
  ['css', 'CSS only'],
] as const;

type ThemeName = keyof typeof themes;
const THEME_KEY = 'pf-examples-theme';

/** Writes a theme's CSS variables on :root and matches the native colour scheme to its background. */
function applyTheme(name: ThemeName): void {
  let style = document.getElementById('pf-theme') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'pf-theme';
    document.head.prepend(style);
  }
  const data = themes[name].data as { bodyBackgroundColor?: string };
  style.textContent = getThemeCssText(themes[name].data);
  document.documentElement.style.colorScheme = isDark(String(data.bodyBackgroundColor ?? '#fff')) ? 'dark' : 'light';
  localStorage.setItem(THEME_KEY, name);
}

function isDark(hex: string): boolean {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
}

/** The header: the group links (the current one marked) and the theme picker. */
function drawHeader(): void {
  const page = location.pathname.split('/').pop()?.replace(/\.html$/, '') || 'index';
  const header = document.createElement('header');
  header.className = 'app-header';
  const names = Object.keys(themes) as ThemeName[];
  const saved = localStorage.getItem(THEME_KEY) as ThemeName | null;
  const current = saved && names.includes(saved) ? saved : 'light';
  header.innerHTML = `
    <a class="app-header__home" href="./index.html">pf elements</a>
    <nav aria-label="Component groups"><ul>${GROUPS.map(
      ([slug, label]) => `<li><a href="./${slug}.html"${slug === page ? ' aria-current="page"' : ''}>${label}</a></li>`,
    ).join('')}</ul></nav>
    <label class="app-header__theme">Theme <select>${names
      .map((n) => `<option value="${n}"${n === current ? ' selected' : ''}>${n}</option>`)
      .join('')}</select></label>`;
  header.querySelector('select')!.addEventListener('change', (e) => applyTheme((e.target as HTMLSelectElement).value as ThemeName));
  document.body.prepend(header);
  applyTheme(current);
}

/** Every event the library fires, so the log shows what a page would hear. */
const EVENTS = [
  'pf-change', 'pf-toggle', 'pf-close', 'pf-select', 'pf-search', 'pf-remove', 'pf-reload', 'pf-reloaded', 'pf-sort', 'pf-filter',
  'pf-page', 'pf-selection-change', 'pf-expand', 'pf-finish', 'pf-in-view', 'pf-resize', 'pf-collapse', 'pf-navigate',
  'pf-dismiss', 'pf-select-point', 'pf-toggle-series',
];

/** A collapsible log of the latest events (the element, the event and its detail); closed, it shows a count. */
function drawLog(): void {
  const log = document.createElement('details');
  log.className = 'app-log';
  log.innerHTML = '<summary>Events <span>0</span></summary><ol aria-live="polite"></ol><button type="button">Clear</button>';
  const list = log.querySelector('ol')!;
  const count = log.querySelector('summary span')!;
  let total = 0;
  log.querySelector('button')!.addEventListener('click', () => {
    list.replaceChildren();
    count.textContent = String((total = 0));
  });
  document.body.append(log);
  for (const type of EVENTS) {
    document.addEventListener(type, (event) => {
      const el = event.target as HTMLElement;
      const who = el.localName + (el.id ? `#${el.id}` : '');
      const item = document.createElement('li');
      item.textContent = `${who} ${type} ${describe((event as CustomEvent).detail)}`;
      list.prepend(item);
      while (list.children.length > 30) list.lastElementChild!.remove();
      count.textContent = String(++total);
    }, true);
  }
}

/** A short, safe summary of an event's detail (elements by tag, long values clipped). */
function describe(detail: unknown): string {
  if (detail == null) return '';
  try {
    const text = JSON.stringify(detail, (_key, value) =>
      value instanceof Element ? `<${value.localName}>` : typeof value === 'function' ? undefined : value,
    );
    return text.length > 120 ? `${text.slice(0, 117)}…` : text;
  } catch {
    return '';
  }
}

drawHeader();
drawLog();
