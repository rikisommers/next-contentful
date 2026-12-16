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
    const { el, input, key, type, options, active } = await mount('typeahead');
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
    const { el, input, key, type, active } = await mount('multiple typeahead');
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

  it('without typeahead the field is read-only: Space and Enter open and choose, letters move', async () => {
    const { el, input, key, active } = await mount();
    expect(input.readOnly).toBe(true);
    expect(input.hasAttribute('aria-autocomplete')).toBe(false);
    await key(' ');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe('Banana');
    await key('l');
    expect(active()).toContain('Lemon');
    await key('l');
    expect(active()).toContain('Lime'); // the same letter again moves on
    await key('Enter'); // Space just after letters would continue the word
    expect(el.value).toBe('lime');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    await key('Enter');
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('hint, error and info text; invalid and required are marked', async () => {
    const { el, input } = await mount('required invalid hint-text="Pick one" error-text="Choose a fruit" info-text="Seasonal stock"');
    const root = el.shadowRoot!;
    expect(root.querySelector('[data-name="select-hint"]')!.textContent).toBe('Pick one');
    expect(root.querySelector('[data-name="select-error"]')!.textContent).toBe('Choose a fruit');
    expect(input.getAttribute('aria-describedby')).toBe('hint error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(root.querySelector('.required')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('[data-name="select-info"]')!.getAttribute('aria-label')).toBe('More information');
    expect(root.querySelector('pf-tooltip')!.textContent).toContain('Seasonal stock');
    el.invalid = false;
    await el.updateComplete;
    expect(root.querySelector('[data-name="select-error"]')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe('hint');
  });

  it('readonly shows the value but never opens or changes; no required mark', async () => {
    const { el, input, key } = await mount('readonly required clearable multiple');
    await key('ArrowDown');
    await key(' ');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-readonly')).toBe('true');
    const root = el.shadowRoot!;
    expect(root.querySelector('.required')).toBeNull();
    expect(root.querySelector('.chevron')).toBeNull();
    expect(root.querySelector('[data-name="select-clear-main"]')).toBeNull();
    expect(root.querySelector('[part="chip"] button')).toBeNull();
    expect(el.values).toEqual(['banana']);
  });

  it('clearable: a button clears the choice and reports it', async () => {
    const { el, input } = await mount('clearable');
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    const clear = el.shadowRoot!.querySelector<HTMLButtonElement>('[data-name="select-clear-main"]')!;
    expect(clear.getAttribute('aria-label')).toBe('Clear selection');
    clear.click();
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(input.value).toBe('');
    expect(onChange.mock.calls[0][0].detail).toEqual({ value: '', values: [] });
    expect(onChange.mock.calls[0][0].composed).toBe(true);
    expect(el.shadowRoot!.querySelector('[data-name="select-clear-main"]')).toBeNull();
  });

  it('keep-open: a single select stays open after choosing', async () => {
    const { el, input, key } = await mount('keep-open');
    await key('ArrowDown');
    await key('ArrowDown');
    await key('Enter');
    expect(el.value).toBe('lemon');
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('allow-custom offers what was typed and shows it verbatim', async () => {
    const { el, input, key, type, options } = await mount('typeahead allow-custom');
    await type('Mango');
    const custom = el.shadowRoot!.querySelector('[data-name="select-custom-option"]')!;
    expect(custom.textContent!.trim()).toBe('Use "Mango"');
    expect(options()).toHaveLength(1);
    await key('Enter');
    expect(el.value).toBe('Mango');
    expect(input.value).toBe('Mango');
    await type('apple');
    expect(el.shadowRoot!.querySelector('[data-name="select-custom-option"]')).toBeNull(); // an option has it
  });

  it('a value no option has shows empty unless allow-custom', async () => {
    const { el, input } = await mount();
    el.value = 'mango';
    await el.updateComplete;
    expect(input.value).toBe('');
  });

  it('max-rendered-options caps the rows and says how many more', async () => {
    const { el, key, options } = await mount('max-rendered-options="2"');
    await key('ArrowDown');
    expect(options()).toHaveLength(2);
    expect(el.shadowRoot!.querySelector('[data-name="select-more-matches"]')!.textContent).toBe('3 more matches. Refine your search.');
  });

  it('menu-max-height sets the list height', async () => {
    const { list } = await mount('menu-max-height="300px"');
    expect(list.getAttribute('style')).toContain('--pf-select-menu-max-height: 300px');
  });

  it('search-debounce-ms waits before filtering and pf-search-change; Enter flushes it', async () => {
    vi.useFakeTimers();
    try {
      const { el, input, key, type, options } = await mount('typeahead search-debounce-ms="200"');
      const onSearch = vi.fn();
      el.addEventListener('pf-search-change', onSearch);
      await type('lem');
      expect(input.value).toBe('lem');
      expect(options()).toHaveLength(5);
      expect(onSearch).not.toHaveBeenCalled();
      vi.advanceTimersByTime(200);
      await el.updateComplete;
      expect(options()).toHaveLength(1);
      expect(onSearch.mock.calls[0][0].detail).toEqual({ query: 'lem' });
      await type('lim');
      await key('Enter');
      expect(el.value).toBe('lime');
    } finally {
      vi.useRealTimers();
    }
  });

  it('options take children as groups; no options says so', async () => {
    const { el, options } = await mount();
    el.options = [{ value: 'fruit', label: 'Fruit', children: [{ value: 'a', label: 'Apple' }, { value: 'b' }] }];
    await el.updateComplete;
    expect(el.options).toEqual([
      { value: 'a', label: 'Apple', disabled: false, group: 'Fruit' },
      { value: 'b', label: 'b', disabled: false, group: 'Fruit' },
    ]);
    expect(options().map((o) => o.textContent!.trim())).toEqual(['Fruit: Apple', 'Fruit: b']);
    el.options = [];
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('[data-name="no-options-available"]')!.textContent).toBe('No options available');
  });

  it('selection-display="count" shows a badge instead of chips and hides the label visually', async () => {
    const { el, input } = await mount('multiple selection-display="count" placeholder="Fruit" hint-text="Hidden"');
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="chip"]')).toBeNull();
    expect(root.querySelector('[data-name="select-count-badge"]')!.textContent).toBe('1');
    expect(root.querySelector('label')!.classList.contains('hidden-label')).toBe(true);
    expect(root.querySelector('[data-name="select-hint"]')).toBeNull();
    expect(input.placeholder).toBe('Fruit');
  });

  it('has the label and input-actions slots', async () => {
    const { el } = await mount();
    const root = el.shadowRoot!;
    expect(root.querySelector('label slot[name="label"]')).not.toBeNull();
    expect(root.querySelector('.field slot[name="input-actions"]')).not.toBeNull();
  });

  it('restores its state from the form', async () => {
    const { el } = await mount('multiple');
    const data = new FormData();
    data.append('fruit', 'apple');
    data.append('fruit', 'lime');
    el.formStateRestoreCallback(data);
    expect(el.values).toEqual(['apple', 'lime']);
  });
});
