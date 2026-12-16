import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-list-selector';
import type { PfListSelector } from '../../elements/components/pf-list-selector';

afterEach(() => document.body.replaceChildren());

const PEOPLE = `
  <option value="ana">Ana</option>
  <option value="ben" selected>Ben</option>
  <option value="cai">Cai</option>
  <option value="dee" disabled>Dee</option>
  <option value="eli">Eli</option>
  <option value="fay" selected>Fay</option>`;

const mount = async (attrs = '', markup = PEOPLE) => {
  document.body.innerHTML = `<form><pf-list-selector label="Team" name="team" ${attrs}>${markup}</pf-list-selector></form>`;
  const el = document.querySelector('pf-list-selector') as PfListSelector;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const list = (side: 'available' | 'chosen') => root.getElementById(side)!;
  const texts = (side: 'available' | 'chosen') => [...list(side).querySelectorAll('[role="option"]')].map((o) => o.textContent!.trim());
  const option = (side: 'available' | 'chosen', label: string) =>
    [...list(side).querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent!.trim() === label)!;
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const key = async (side: 'available' | 'chosen', k: string, init: KeyboardEventInit = {}) => {
    list(side).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true, ...init }));
    await el.updateComplete;
  };
  const click = async (target: HTMLElement, init: MouseEventInit = {}) => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, ...init }));
    await el.updateComplete;
  };
  return { el, root, list, texts, option, button, key, click };
};

describe('pf-list-selector', () => {
  it('keeps its options in the server HTML', () => {
    expect(renderToString(<pf-list-selector label="Team"><option value="a">Ana</option></pf-list-selector>)).toBe(
      '<pf-list-selector label="Team"><option value="a">Ana</option></pf-list-selector>',
    );
  });

  it('shows the selected options as chosen, the rest as available, in two labelled listboxes', async () => {
    const { el, list, texts, root } = await mount();
    expect(el.values).toEqual(['ben', 'fay']);
    expect(texts('available')).toEqual(['Ana', 'Cai', 'Dee', 'Eli']);
    expect(texts('chosen')).toEqual(['Ben', 'Fay']);
    expect(list('available').getAttribute('aria-multiselectable')).toBe('true');
    expect(list('chosen').getAttribute('aria-labelledby')).toBe('label chosen-label');
    expect(root.getElementById('chosen-label')!.textContent).toBe('Chosen');
  });

  it('moves marked items across with the buttons, keeping them marked', async () => {
    const { el, texts, option, button, click } = await mount();
    const onChange = vi.fn();
    el.addEventListener('pf-change', (e) => onChange((e as CustomEvent).detail));
    expect(button('Add marked').disabled).toBe(true);
    await click(option('available', 'Cai'));
    await click(option('available', 'Ana'), { ctrlKey: true });
    expect(option('available', 'Cai').getAttribute('aria-selected')).toBe('true');
    button('Add marked').click();
    await el.updateComplete;
    // Moved in markup order, appended to the chosen.
    expect(el.values).toEqual(['ben', 'fay', 'ana', 'cai']);
    expect(onChange).toHaveBeenLastCalledWith({ values: ['ben', 'fay', 'ana', 'cai'] });
    expect(option('chosen', 'Ana').getAttribute('aria-selected')).toBe('true');
    button('Remove marked').click();
    await el.updateComplete;
    expect(texts('chosen')).toEqual(['Ben', 'Fay']);
    expect(texts('available')).toEqual(['Ana', 'Cai', 'Dee', 'Eli']);
  });

  it('adds and removes all, skipping disabled options', async () => {
    const { el, button } = await mount();
    button('Add all').click();
    await el.updateComplete;
    expect(el.values).toEqual(['ben', 'fay', 'ana', 'cai', 'eli']);
    button('Remove all').click();
    await el.updateComplete;
    expect(el.values).toEqual([]);
  });

  it('marks a range with Shift click and moves an item with a double click', async () => {
    const { el, option, click, texts } = await mount();
    await click(option('available', 'Ana'));
    await click(option('available', 'Eli'), { shiftKey: true });
    // Dee is disabled: not part of the range.
    expect(['Ana', 'Cai', 'Dee', 'Eli'].map((l) => option('available', l).getAttribute('aria-selected'))).toEqual(['true', 'true', 'false', 'true']);
    option('chosen', 'Ben').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(texts('chosen')).toEqual(['Fay']);
  });

  it('works from the keyboard: arrows, Space, Shift, Ctrl+A, Enter and Delete', async () => {
    const { el, root, list, option, key } = await mount();
    list('available').dispatchEvent(new FocusEvent('focus'));
    await el.updateComplete;
    expect(list('available').getAttribute('aria-activedescendant')).toBe(option('available', 'Ana').id);
    await key('available', 'ArrowDown');
    expect(list('available').getAttribute('aria-activedescendant')).toBe(option('available', 'Cai').id);
    // Moving marks the item reached; Ctrl moves without marking; Space toggles.
    expect(option('available', 'Cai').getAttribute('aria-selected')).toBe('true');
    await key('available', 'ArrowDown', { ctrlKey: true });
    expect(option('available', 'Dee').getAttribute('aria-selected')).toBe('false');
    expect(option('available', 'Cai').getAttribute('aria-selected')).toBe('true');
    await key('available', 'ArrowUp', { ctrlKey: true });
    await key('available', ' ');
    await key('available', ' ');
    expect(option('available', 'Cai').getAttribute('aria-selected')).toBe('true');
    await key('available', 'Enter');
    expect(el.values).toEqual(['ben', 'fay', 'cai']);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Cai added to Chosen');
    await key('available', 'a', { ctrlKey: true });
    expect(option('available', 'Dee').getAttribute('aria-selected')).toBe('false');
    expect(option('available', 'Eli').getAttribute('aria-selected')).toBe('true');
    await key('chosen', 'Home');
    await key('chosen', 'ArrowDown', { shiftKey: true });
    await key('chosen', 'Delete');
    expect(el.values).toEqual(['cai']);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('2 items removed from Chosen');
  });

  it('reorders chosen items with reorder', async () => {
    const { el, option, button, click, key } = await mount('reorder');
    await click(option('chosen', 'Fay'));
    button('Move up').click();
    await el.updateComplete;
    expect(el.values).toEqual(['fay', 'ben']);
    expect(button('Move up').disabled).toBe(true);
    await key('chosen', 'ArrowDown', { altKey: true });
    expect(el.values).toEqual(['ben', 'fay']);
    // After a move, Home marks the first item, so Alt+Down moves it rather than what was moved.
    await key('chosen', 'Home');
    await key('chosen', 'ArrowDown', { altKey: true });
    expect(el.values).toEqual(['fay', 'ben']);
  });

  it('filters each list', async () => {
    const { el, root, texts } = await mount('searchable');
    const [filter] = root.querySelectorAll<HTMLInputElement>('input[type="search"]');
    expect(filter.getAttribute('aria-label')).toBe('Filter Available');
    filter.value = 'e';
    filter.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(texts('available')).toEqual(['Dee', 'Eli']);
  });

  it('stops at max', async () => {
    const { el, button } = await mount('max="3" required');
    button('Add all').click();
    await el.updateComplete;
    expect(el.values).toEqual(['ben', 'fay', 'ana']);
    expect(button('Add all').disabled).toBe(true);
    button('Remove all').click();
    await el.updateComplete;
    expect(el.values).toEqual([]);
  });

  it('resets with its form', async () => {
    const { el, button } = await mount();
    button('Remove all').click();
    await el.updateComplete;
    el.formResetCallback(); // happy-dom has no form-associated elements: call what the form would
    await el.updateComplete;
    expect(el.values).toEqual(['ben', 'fay']);
  });
});
