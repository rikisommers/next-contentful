/**
 * The example app's shell, shared by every page: registers the library, loads its CSS (the design
 * tokens included), draws the group navigation and the token editor, and logs the components' `pf-*` events.
 */
import { registerIcons, BASE_ICONS, registerLocale } from '../../../elements/components/index';
import { ja } from '../../../elements/components/messages-ja';
import './app.css';

registerIcons(BASE_ICONS);
registerLocale('ja', ja);

// The elements' pre-upgrade styles, as a page would link them.
import.meta.glob('../../../elements/components/*.css', { eager: true });

const TOKENS_KEY = 'pf-examples-tokens';
const LANG_KEY = 'pf-examples-lang';

export const GROUPS = [
  ['forms', 'Forms and actions'],
  ['navigation', 'Navigation'],
  ['overlays', 'Overlays'],
  ['data', 'Data'],
  ['feedback', 'Feedback'],
  ['layout', 'Layout'],
  ['decoration', 'Decoration and utilities'],
  ['prompt', 'Prompt'],
] as const;

/**
 * The header: the group links (the current one marked) and the Tokens button, which opens the token
 * editor in a panel at the side. The elements read the library's design tokens (tokens.css); the
 * editor changes them live, switches light and dark, and sets the input density. The Language
 * picker sets the components' language (English or Japanese).
 */
function drawHeader(): void {
  const page = location.pathname.split('/').pop()?.replace(/\.html$/, '') || 'index';
  const header = document.createElement('header');
  header.className = 'app-header';
  header.innerHTML = `
    <a class="app-header__home" href="./index.html">pf elements</a>
    <nav aria-label="Component groups"><ul>${GROUPS.map(
      ([slug, label]) => `<li><a href="./${slug}.html"${slug === page ? ' aria-current="page"' : ''}>${label}</a></li>`,
    ).join('')}</ul></nav>
    <label class="app-header__lang">Language <select><option value="en">English</option><option value="ja">日本語</option></select></label>
    <button type="button" class="app-header__tokens" aria-expanded="false" aria-controls="app-tokens">Tokens</button>`;
  document.body.prepend(header);

  // The components' language: `lang` on the page's content (the header stays English); they re-render when it changes.
  const lang = header.querySelector<HTMLSelectElement>('.app-header__lang select')!;
  const setLang = (value: string) => {
    document.querySelector('main')?.setAttribute('lang', value);
    lang.value = value;
    localStorage.setItem(LANG_KEY, value);
  };
  lang.addEventListener('change', () => setLang(lang.value));
  setLang(localStorage.getItem(LANG_KEY) || 'en');

  const panel = document.createElement('aside');
  panel.id = 'app-tokens';
  panel.className = 'app-tokens';
  panel.setAttribute('aria-label', 'Token editor');
  panel.hidden = true;
  panel.innerHTML = '<pf-token-editor></pf-token-editor>';
  document.body.append(panel);
  const toggle = header.querySelector<HTMLButtonElement>('.app-header__tokens')!;
  const show = (open: boolean) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('app--tokens', open);
    localStorage.setItem(TOKENS_KEY, open ? 'open' : '');
  };
  toggle.addEventListener('click', () => show(panel.hidden));
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      show(false);
      toggle.focus();
    }
  });
  show(localStorage.getItem(TOKENS_KEY) === 'open');
}

/** Every event the library fires, so the log shows what a page would hear. */
const EVENTS = [
  'pf-change', 'pf-toggle', 'pf-close', 'pf-select', 'pf-search', 'pf-remove', 'pf-reload', 'pf-reloaded', 'pf-sort', 'pf-filter',
  'pf-page', 'pf-selection-change', 'pf-expand', 'pf-finish', 'pf-in-view', 'pf-resize', 'pf-collapse', 'pf-navigate',
  'pf-dismiss', 'pf-select-point', 'pf-toggle-series', 'pf-activate', 'pf-submit', 'pf-cancel', 'pf-submit', 'pf-stop', 'pf-new-thread', 'pf-copy', 'pf-vote', 'pf-retry', 'pf-edit',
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
