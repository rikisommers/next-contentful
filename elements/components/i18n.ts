/**
 * Translations for the elements' built-in text: labels, button text, status words, validation
 * messages and announcements. English is built in: each element imports only its own groups from
 * `messages-en.ts` (`common` and its own) and hands them to its `LocaleController`. Another language
 * is a catalogue the page registers once with `registerLocale()` (Japanese ships as `messages-ja.ts`).
 * An element speaks the language of its closest `lang` attribute, looking out through shadow roots
 * to the document, and re-renders when that attribute or the registered catalogues change.
 * Attributes the page sets (`clear-label`, `search-label` …) still win over the catalogue.
 * @module elements/components/i18n
 */
import type { ReactiveController, ReactiveControllerHost } from '@lit/reactive-element';
import type { Messages } from './messages-en';

export type { Messages } from './messages-en';

/** A catalogue for another language: any of the English keys; a missing key falls back to English. */
export type LocaleMessages = Partial<Messages>;

const catalogues = new Map<string, LocaleMessages>();
const merged = new Map<string, LocaleMessages>();
/** Per element's English messages, the merged messages per language. */
let resolved = new WeakMap<object, Map<string, object>>();
const hosts = new Set<ReactiveControllerHost>();
let observer: MutationObserver | null = null;

const refresh = (): void => {
  for (const host of hosts) host.requestUpdate();
};

/**
 * Registers (or extends) the catalogue for `lang` (`ja`, `pt-BR`). Elements in that language
 * re-render with it. Call it again to add or change keys.
 */
export function registerLocale(lang: string, messages: LocaleMessages): void {
  const key = lang.toLowerCase();
  catalogues.set(key, { ...catalogues.get(key), ...messages });
  merged.clear();
  resolved = new WeakMap();
  refresh();
}

/** The languages that have a catalogue, English first. */
export const registeredLocales = (): string[] => ['en', ...[...catalogues.keys()].filter((lang) => lang !== 'en')];

/**
 * The language of `node`: the closest `lang` attribute, through shadow roots, then the document's.
 * `undefined` when none is set: the text is then English, and dates and numbers follow the browser.
 */
export function localeOf(node: Node | null | undefined): string | undefined {
  let current: Node | null | undefined = node;
  while (current) {
    if (current instanceof Element) {
      const lang = current.closest('[lang]')?.getAttribute('lang');
      if (lang) return lang;
    }
    const root = current.getRootNode();
    current = root instanceof ShadowRoot ? root.host : null;
  }
  return (typeof document !== 'undefined' && document.documentElement.lang) || undefined;
}

/**
 * The registered messages for `lang`: its own catalogue over its base language's (`pt-BR` over
 * `pt`). Keys it lacks are the element's English ones.
 */
export function messagesFor(lang: string): LocaleMessages {
  const key = lang.toLowerCase();
  let found = merged.get(key);
  if (!found) {
    const base = key.split('-')[0];
    found = { ...(base !== key ? catalogues.get(base) : undefined), ...catalogues.get(key) };
    merged.set(key, found);
  }
  return found;
}

/** `defaults` (an element's English messages) in `lang`: each key from the catalogue when it has one. */
export function translate<M extends Record<string, string>>(defaults: M, lang: string | undefined): M {
  const key = (lang ?? 'en').toLowerCase();
  let byLang = resolved.get(defaults);
  if (!byLang) resolved.set(defaults, (byLang = new Map()));
  let found = byLang.get(key) as M | undefined;
  if (!found) {
    const catalogue = messagesFor(key) as Record<string, string | undefined>;
    found = { ...defaults };
    for (const name of Object.keys(defaults)) {
      const text = catalogue[name];
      if (text !== undefined) (found as Record<string, string>)[name] = text;
    }
    byLang.set(key, found);
  }
  return found;
}

/** Fills `{name}` placeholders. A catalogue puts them where its language needs them, so never build these strings by joining. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/**
 * Picks the singular or plural form of a message for `n` in `lang` and fills `{n}` (and any other
 * values): `one` is used when the language's plural rules say "one" (English 1; never in Japanese).
 */
export function plural(lang: string | undefined, n: number, one: string, other: string, values: Record<string, string | number> = {}): string {
  let category = n === 1 ? 'one' : 'other';
  try {
    category = new Intl.PluralRules(lang).select(n);
  } catch {
    // An unknown language tag: English rules.
  }
  return format(category === 'one' ? one : other, { n: n.toLocaleString(lang), ...values });
}

const watch = (): void => {
  if (observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'], subtree: true });
};

/**
 * Gives an element its messages and re-renders it when its language changes (a `lang` attribute
 * anywhere in the document, or a catalogue registered). `defaults` is the element's English text
 * (groups from `messages-en.ts`, one object per element): `this.#i18n.t.clear`, `this.#i18n.lang`.
 */
export class LocaleController<M extends Record<string, string>> implements ReactiveController {
  readonly #host: ReactiveControllerHost & Element;
  readonly defaults: M;

  constructor(host: ReactiveControllerHost & Element, defaults: M = {} as M) {
    this.#host = host;
    this.defaults = defaults;
    host.addController(this);
  }

  hostConnected(): void {
    hosts.add(this.#host);
    watch();
  }

  hostDisconnected(): void {
    hosts.delete(this.#host);
  }

  /** The element's language (`localeOf`), for `Intl` formats: `undefined` follows the browser. */
  get lang(): string | undefined {
    return localeOf(this.#host);
  }

  /** The element's messages, in its language. */
  get t(): M {
    return translate(this.defaults, this.lang);
  }

  /** A plural message for `n` in the element's language. */
  plural(n: number, one: string, other: string, values?: Record<string, string | number>): string {
    return plural(this.lang, n, one, other, values);
  }
}
