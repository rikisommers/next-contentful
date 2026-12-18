import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-button-group';
import type { PfButtonGroup, PfButtonSwitch } from '../../elements/components/pf-button-group';

afterEach(() => document.body.replaceChildren());

const mount = async <T extends PfButtonGroup>(markup: string, tag = 'pf-button-group') => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T;
  await el.updateComplete;
  const buttons = () => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('[part="button"]')];
  const settle = () => el.updateComplete;
  return { el, buttons, settle };
};

const VIEWS = `<pf-button-group label="View"><option value="list">List</option><option value="grid" selected>Grid</option><option value="map" disabled>Map</option><option value="table">Table</option></pf-button-group>`;

describe('pf-button-group', () => {
  it('keeps its options in the server HTML', () => {
    expect(renderToString(<pf-button-group label="View"><option value="a">A</option></pf-button-group>)).toBe(
      '<pf-button-group label="View"><option value="a">A</option></pf-button-group>',
    );
  });

  it('renders a named radio group from the options, starting from selected', async () => {
    const { el, buttons } = await mount(VIEWS);
    const group = el.shadowRoot!.querySelector('[part="group"]')!;
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(el.shadowRoot!.getElementById(group.getAttribute('aria-labelledby')!)!.textContent).toBe('View');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['List', 'Grid', 'Map', 'Table']);
    expect(el.value).toBe('grid');
    expect(buttons().map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false']);
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(buttons()[2].disabled).toBe(true);
  });

  it('a click chooses and fires pf-change once; choosing the same again does nothing', async () => {
    const { el, buttons, settle } = await mount(VIEWS);
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    buttons()[0].click();
    await settle();
    expect(el.value).toBe('list');
    buttons()[0].click();
    expect(onChange.mock.calls.map((c) => c[0].detail)).toEqual([{ value: 'list', values: ['list'], index: 0 }]);
    el.value = 'table';
    await settle();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('arrows move and choose, skipping disabled options and wrapping', async () => {
    const { el, buttons, settle } = await mount(VIEWS);
    const key = async (k: string) => {
      buttons().find((b) => b.tabIndex === 0)!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));
      await settle();
    };
    await key('ArrowRight');
    expect(el.value).toBe('table');
    await key('ArrowRight');
    expect(el.value).toBe('list');
    await key('ArrowLeft');
    expect(el.value).toBe('table');
    await key('Home');
    expect(el.value).toBe('list');
  });

  it('multiple: toggle buttons, values in option order', async () => {
    const { el, buttons, settle } = await mount(`<pf-button-group multiple label="Style"><option value="b" selected>Bold</option><option value="i">Italic</option><option value="u" selected>Underline</option></pf-button-group>`);
    expect(el.shadowRoot!.querySelector('[part="group"]')!.getAttribute('role')).toBe('group');
    expect(el.values).toEqual(['b', 'u']);
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'true']);
    expect(buttons().every((b) => !b.hasAttribute('tabindex'))).toBe(true);
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    buttons()[1].click();
    await settle();
    expect(el.values).toEqual(['b', 'i', 'u']);
    buttons()[0].click();
    await settle();
    expect(onChange.mock.calls.map((c) => c[0].detail)).toEqual([
      { value: 'i', values: ['b', 'i', 'u'], index: 1 },
      { value: 'b', values: ['i', 'u'], index: 0 },
    ]);
  });

  it('options from script, an icon-only option named by its label, hint, info and error text', async () => {
    const { el, buttons, settle } = await mount(`<pf-button-group label="Align" hint-text="Text alignment" info-text="Applies to the selection" error-text="Pick one" invalid>
      <svg slot="icon-left"></svg><option value="left" label="Align left"></option><option value="center">Centre</option></pf-button-group>`);
    expect(buttons()[0].getAttribute('aria-label')).toBe('Align left');
    expect(buttons()[0].classList.contains('icon-only')).toBe(true);
    const group = el.shadowRoot!.querySelector('[part="group"]')!;
    expect(group.getAttribute('aria-describedby')).toBe('hint error');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(el.shadowRoot!.querySelector('[part="info"]')!.closest('pf-tooltip')!.textContent).toContain('Applies to the selection');
    el.options = [{ value: 'x', label: 'X' }, { value: 'y', label: 'Y', disabled: true }];
    await settle();
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['X', 'Y']);
  });

  it('a disabled group presses nothing', async () => {
    const { el, buttons, settle } = await mount(VIEWS.replace('label="View"', 'label="View" disabled'));
    expect(buttons().every((b) => b.disabled)).toBe(true);
    buttons()[0].click();
    await settle();
    expect(el.value).toBe('grid');
  });
});

describe('pf-button-switch', () => {
  it('an Off/On radio group from checked; a press fires { checked }', async () => {
    const { el, buttons, settle } = await mount<PfButtonSwitch>('<pf-button-switch label="Notifications"></pf-button-switch>', 'pf-button-switch');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Off', 'On']);
    expect(buttons().map((b) => b.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    buttons()[1].click();
    await settle();
    expect(el.checked).toBe(true);
    expect(el.hasAttribute('checked')).toBe(true);
    expect(onChange.mock.calls[0][0].detail).toEqual({ checked: true });
    el.checked = false;
    await settle();
    expect(buttons().map((b) => b.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('takes its own labels and starts from checked', async () => {
    const { buttons } = await mount('<pf-button-switch checked off-label="Hide" on-label="Show"></pf-button-switch>', 'pf-button-switch');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Hide', 'Show']);
    expect(buttons()[1].getAttribute('aria-checked')).toBe('true');
  });
});
