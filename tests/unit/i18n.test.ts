import { afterEach, describe, expect, it } from 'vitest';
import { format, localeOf, plural, registerLocale, translate } from '../../elements/components/i18n';
import { en, type Messages } from '../../elements/components/messages-en';
import { ja } from '../../elements/components/messages-ja';
import { presetLabel, rangeError } from '../../elements/components/time-range';
import '../../elements/components/pf-chip-list';
import '../../elements/components/pf-table';
import type { PfChipList } from '../../elements/components/pf-chip-list';
import type { PfTable } from '../../elements/components/pf-table';

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('lang');
});

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('catalogues', () => {
  it('Japanese has every English key and nothing else', () => {
    expect(Object.keys(ja).sort()).toEqual(Object.keys(en).sort());
  });

  it('every Japanese message keeps the English one\'s placeholders', () => {
    for (const key of Object.keys(en) as (keyof Messages)[]) {
      expect(placeholders(ja[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('no Japanese message is left in English', () => {
    const same = (Object.keys(en) as (keyof Messages)[]).filter((key) => /[a-z]{3}/i.test(ja[key].replace(/\{\w+\}|WCAG|AA|Shift|Home/g, '')));
    expect(same).toEqual([]);
  });
});

describe('lookup', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(format('{a} of {b} {c}', { a: 1, b: 'two' })).toBe('1 of two {c}');
  });

  it('picks the plural form by the language\'s rules', () => {
    expect(plural('en', 1, '{n} row', '{n} rows')).toBe('1 row');
    expect(plural('en', 1200, '{n} row', '{n} rows')).toBe('1,200 rows');
  });

  it('a regional language falls back to its base, then English', () => {
    registerLocale('xx', { clear: 'Base clear' });
    registerLocale('xx-YY', { remove: 'Regional remove' });
    const t = translate({ remove: 'Remove', clear: 'Clear', apply: 'Apply' }, 'xx-YY');
    expect([t.remove, t.clear, t.apply]).toEqual(['Regional remove', 'Base clear', 'Apply']);
  });

  it('an element speaks its closest lang, through shadow roots, then the document\'s', () => {
    document.body.innerHTML = '<div lang="ja"><span id="a"></span></div><div id="host"></div><span id="b"></span>';
    const host = document.getElementById('host')!;
    const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('i'));
    expect(localeOf(document.getElementById('a'))).toBe('ja');
    expect(localeOf(inner)).toBeUndefined();
    host.setAttribute('lang', 'fr');
    expect(localeOf(inner)).toBe('fr');
    document.documentElement.lang = 'de';
    expect(localeOf(document.getElementById('b'))).toBe('de');
  });

  it('the time range helpers take the catalogue', () => {
    expect(presetLabel('24h', ja)).toBe('直近24時間');
    expect(presetLabel('1h', ja)).toBe('直近1時間');
    expect(rangeError(null, new Date(), null, null, 0, ja)).toBe('開始日時を指定してください。');
  });
});

describe('elements', () => {
  it('use the registered language and re-render when lang changes; attributes still win', async () => {
    registerLocale('ja', ja);
    document.body.innerHTML = '<div lang="ja"><pf-chip-list><option>A</option><option>B</option></pf-chip-list><pf-chip-list clear-label="Reset"><option>A</option><option>B</option></pf-chip-list></div>';
    const [list, own] = [...document.querySelectorAll<PfChipList>('pf-chip-list')];
    await list.updateComplete;
    await own.updateComplete;
    const clear = (el: PfChipList) => el.shadowRoot!.querySelector('.clear')!.textContent!.trim();
    expect(clear(list)).toBe('すべて消去');
    expect(list.shadowRoot!.querySelector('.remove')!.getAttribute('aria-label')).toBe('Aを削除');
    expect(clear(own)).toBe('Reset');

    list.parentElement!.setAttribute('lang', 'en');
    await new Promise((resolve) => setTimeout(resolve));
    await list.updateComplete;
    expect(clear(list)).toBe('Clear all');
  });

  it('pf-table formats its pager and search in the language', async () => {
    registerLocale('ja', ja);
    document.documentElement.lang = 'ja';
    document.body.innerHTML = `<pf-table searchable page-size="1"><table><thead><tr><th>Name</th></tr></thead>
      <tbody><tr><td>A</td></tr><tr><td>B</td></tr></tbody></table></pf-table>`;
    const table = document.querySelector('pf-table') as PfTable;
    await table.updateComplete;
    await table.updateComplete;
    const root = table.shadowRoot!;
    expect(root.querySelector('.range')!.textContent).toBe('2件中 1～1件');
    expect(root.querySelector('nav')!.getAttribute('aria-label')).toBe('ページ');
    expect(root.querySelector('input[type="search"]')!.closest('label')!.textContent).toContain('行をフィルター');
  });
});
