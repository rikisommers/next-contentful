import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-select';
import type { PfSelect } from '../../elements/components/pf-select';

afterEach(() => document.body.replaceChildren());

const FRUIT = `
  <option value="apple">Apple</option>
  <option value="banana" selected>Banana</option>
  <option value="cherry" disabled>Cherry</option>
  <optgroup label="Citrus"><option value="lemon">Lemon</option><option value="lime">Lime</option></optgroup>`;

/** happy-dom has no popover API: stand in for it. */
const mount = async (attrs = '', markup = FRUIT) => {
  document.body.innerHTML = `<form><pf-select label="Fruit" name="fruit" ${attrs}>${markup}</pf-select></form>`;
  const el = document.querySelector('pf-select') as PfSelect;
  await el.updateComplete;
  const list = el.shadowRoot!.querySelector<HTMLElement>('[role="listbox"]')!;
  list.showPopover = vi.fn();
  list.hidePopover = vi.fn();
  const input = el.shadowRoot!.querySelector('input')!;
  const key = async (k: string, init: KeyboardEventInit = {}) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true, ...init }));
    await el.updateComplete;
  };
  const type = async (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await el.updateComplete;
  };
  const options = () => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')];
  const active = () => {
    const id = input.getAttribute('aria-activedescendant');
    return id ? el.shadowRoot!.getElementById(id)?.textContent?.trim() : null;
  };
  return { el, input, list, key, type, options, active };
};

describe('pf-select', () => {
  it('keeps its options in the server HTML', () => {
    expect(renderToString(<pf-select label="Fruit"><option value="a">Apple</option></pf-select>)).toBe(
      '<pf-select label="Fruit"><option value="a">Apple</option></pf-select>',
    );
  });

  it('reads the options and the selected one; the input is a labelled combobox', async () => {
    const { el, input, options } = await mount();
    expect(el.options.map((o) => o.value)).toEqual(['apple', 'banana', 'cherry', 'lemon', 'lime']);
    expect(el.options[3].group).toBe('Citrus');
    expect(el.value).toBe('banana');
    expect(input.value).toBe('Banana');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(el.shadowRoot!.querySelector('label')!.htmlFor).toBe(input.id);
    expect(options()[2].getAttribute('aria-disabled')).toBe('true');
    expect(options()[1].getAttribute('aria-selected')).toBe('true');
  });

  it('Down opens on the chosen option and moves, skipping disabled ones; Enter chooses', async () => {
    const { el, input, list, key, active } = await mount();
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    await key('ArrowDown');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(list.showPopover).toHaveBeenCalled();
    expect(active()).toBe('Banana');
    await key('ArrowDown');
    expect(active()).toContain('Lemon'); // Cherry is disabled
    await key('End');
    expect(active()).toContain('Lime');
    await key('ArrowDown');
    expect(active()).toBe('Apple'); // wraps
    await key('Enter');
    expect(el.value).toBe('apple');
    expect(input.value).toBe('Apple');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: 'apple', values: ['apple'] });
  });

  it('typing filters (ignoring case and accents) and announces the count; Esc closes, then restores', async () => {
    const { el, input, key, type, options, active } = await mount();
    await type('LI');
    expect(options().map((o) => o.textContent!.trim())).toEqual(['Citrus: Lime']);
    expect(active()).toContain('Lime');
    expect(el.shadowRoot!.querySelector('[role="status"]')!.textContent).toBe('1 result');
    await type('zz');
    expect(options()).toHaveLength(0);
    expect(el.shadowRoot!.querySelector('.empty')!.textContent).toBe('No matches');
    await key('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.value).toBe('Banana'); // single select shows its choice again
  });

  it('multiple: toggles values, keeps the list open, shows chips, Backspace removes the last', async () => {
    const { el, input, key, type, active } = await mount('multiple');
    expect(el.values).toEqual(['banana']);
    await type('l');
    expect(active()).toBe('Apple');
    await key('Enter');
    expect(el.values).toEqual(['banana', 'apple']);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.value).toBe('');
    const chips = el.shadowRoot!.querySelectorAll('[part="chip"] button');
    expect([...chips].map((b) => b.getAttribute('aria-label'))).toEqual(['Remove Banana', 'Remove Apple']);
    await key('Backspace');
    expect(el.values).toEqual(['banana']);
    (el.shadowRoot!.querySelector('[part="chip"] button') as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.values).toEqual([]);
  });

  it('options set from script replace the markup', async () => {
    const { el, options } = await mount();
    el.options = [{ value: 'x', label: 'Xigua' }];
    await el.updateComplete;
    expect(options().map((o) => o.textContent!.trim())).toEqual(['Xigua']);
  });

  it('choosing with the mouse', async () => {
    const { el, key, options } = await mount();
    await key('ArrowDown');
    options()[3].click();
    await el.updateComplete;
    expect(el.value).toBe('lemon');
  });
});
