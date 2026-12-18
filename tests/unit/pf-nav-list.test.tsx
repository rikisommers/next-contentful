import { afterEach, describe, it, expect, vi } from 'vitest';
import { act } from '@testing-library/react';
import '../../elements/components/pf-nav-list';
import type { PfNavList } from '../../elements/components/pf-nav-list';

afterEach(() => {
  document.body.replaceChildren();
});

const settle = (el: PfNavList) => act(async () => { await el.updateComplete; await el.updateComplete; });
const mount = async (markup: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector('pf-nav-list') as PfNavList;
  await settle(el);
  return el;
};
const items = (el: PfNavList) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.item')];
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('pf-nav-list', () => {
  it('reads its items from <option>s, with their extras, and marks the current one', async () => {
    const el = await mount(`<pf-nav-list label="Accounts" value="b">
      <option value="a" data-prefix="01" data-subtitle="Main">Alpha</option>
      <option value="b" data-badge="3">Beta</option>
      <option value="c" disabled>Gamma</option>
    </pf-nav-list>`);
    const rows = items(el);
    expect(rows.map((r) => r.querySelector('.label')!.textContent)).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(rows[0].querySelector('.prefix')!.textContent).toBe('01');
    expect(rows[0].querySelector('.subtitle')!.textContent).toBe('Main');
    expect(rows[1].querySelector('.badge')!.textContent).toBe('3');
    expect(rows[1].getAttribute('aria-current')).toBe('true');
    expect(rows[2].disabled).toBe(true);
    expect(el.shadowRoot!.querySelector('ul')!.getAttribute('aria-label')).toBe('Accounts');
  });

  it('has one Tab stop, on the current row', async () => {
    const el = await mount(`<pf-nav-list value="b"><option value="a">A</option><option value="b">B</option></pf-nav-list>`);
    expect(items(el).map((r) => r.tabIndex)).toEqual([-1, 0]);
  });

  it('a click selects and fires pf-change once; setting value does not fire it', async () => {
    const el = await mount(`<pf-nav-list><option value="a">A</option><option value="b">B</option></pf-nav-list>`);
    const changes = vi.fn();
    el.addEventListener('pf-change', changes);
    items(el)[1].click();
    items(el)[1].click();
    await settle(el);
    expect(el.value).toBe('b');
    expect(changes).toHaveBeenCalledTimes(1);
    expect(changes.mock.calls[0][0].detail).toMatchObject({ value: 'b', item: { value: 'b', label: 'B' } });
    el.value = 'a';
    await settle(el);
    expect(changes).toHaveBeenCalledTimes(1);
    expect(items(el)[0].getAttribute('aria-current')).toBe('true');
  });

  it('arrows move and select, wrapping and skipping disabled rows; Home and End go to the ends', async () => {
    const el = await mount(`<pf-nav-list value="a"><option value="a">A</option><option value="b" disabled>B</option><option value="c">C</option><option value="d">D</option></pf-nav-list>`);
    key(items(el)[0], 'ArrowDown');
    await settle(el);
    expect(el.value).toBe('c');
    key(items(el)[2], 'End');
    await settle(el);
    expect(el.value).toBe('d');
    key(items(el)[3], 'ArrowDown');
    await settle(el);
    expect(el.value).toBe('a');
    key(items(el)[0], 'ArrowUp');
    await settle(el);
    expect(el.value).toBe('d');
  });

  it('takes options from script, with tooltips and an info button beside the row', async () => {
    const el = await mount(`<pf-nav-list info-label="About"></pf-nav-list>`);
    const infos = vi.fn();
    el.addEventListener('pf-info', infos);
    el.options = [
      { value: 'x', label: 'X', tooltip: 'The X one', info: true },
      { value: 'y', label: 'Y', badge: '2', badgeTooltip: 'Two new' },
    ];
    await settle(el);
    const rows = [...el.shadowRoot!.querySelectorAll('li')];
    const info = rows[0].querySelector<HTMLButtonElement>('.info')!;
    expect(info.getAttribute('aria-label')).toBe('About X');
    expect(rows[0].querySelector('.item')!.contains(info)).toBe(false);
    expect(rows[0].querySelector('pf-tooltip')!.textContent).toContain('The X one');
    expect(rows[1].querySelector('pf-tooltip')!.textContent).toContain('Two new');
    info.click();
    expect(infos.mock.calls[0][0].detail.value).toBe('x');
    expect(el.value).toBeUndefined();
  });

  it('puts an icon-<value> slot in each row, shown only when filled', async () => {
    const el = await mount(`<pf-nav-list><option value="a">A</option><svg slot="icon-a"></svg><option value="b">B</option></pf-nav-list>`);
    const icons = [...el.shadowRoot!.querySelectorAll('.icon')];
    expect(icons[0].querySelector('slot')!.getAttribute('name')).toBe('icon-a');
    await settle(el);
    expect(icons[1].classList.contains('filled')).toBe(false);
  });

  it('follows <option>s the page adds later', async () => {
    const el = await mount(`<pf-nav-list><option value="a">A</option></pf-nav-list>`);
    const option = document.createElement('option');
    option.value = 'b';
    option.textContent = 'B';
    el.append(option);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    await settle(el);
    expect(items(el)).toHaveLength(2);
  });
});
