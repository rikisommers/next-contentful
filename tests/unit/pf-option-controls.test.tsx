import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-checkbox-group';
import '../../elements/components/pf-radio-group';
import '../../elements/components/pf-toggle-switch';
import type { PfCheckboxGroup } from '../../elements/components/pf-checkbox-group';
import type { PfRadioGroup } from '../../elements/components/pf-radio-group';
import type { PfToggleSwitch } from '../../elements/components/pf-toggle-switch';
import type { PfCheckbox } from '../../elements/components/pf-checkbox';
import type { PfRadio } from '../../elements/components/pf-radio';

afterEach(() => document.body.replaceChildren());

const settle = async (...els: Array<{ updateComplete: Promise<boolean> }>) => {
  for (let i = 0; i < 2; i++) await Promise.all(els.map((el) => el.updateComplete));
};

describe('pf-checkbox-group', () => {
  it('reads its value from a list or JSON attribute and checks the matching boxes', async () => {
    document.body.innerHTML = `<pf-checkbox-group label="T" value='["b"]'><pf-checkbox value="a"></pf-checkbox><pf-checkbox value="b"></pf-checkbox></pf-checkbox-group>`;
    const group = document.querySelector<PfCheckboxGroup>('pf-checkbox-group')!;
    const boxes = [...document.querySelectorAll<PfCheckbox>('pf-checkbox')];
    await settle(group, ...boxes);
    expect(group.value).toEqual(['b']);
    expect(boxes.map((b) => b.checked)).toEqual([false, true]);
    group.setAttribute('value', 'a, b');
    await settle(group);
    expect(boxes.map((b) => b.checked)).toEqual([true, true]);
  });

  it('options add to or remove from the value with their checked flag', async () => {
    document.body.innerHTML = `<pf-checkbox-group label="T" value="x,y"></pf-checkbox-group>`;
    const group = document.querySelector<PfCheckboxGroup>('pf-checkbox-group')!;
    group.options = [{ value: 'x', checked: false }, { value: 'y' }, { value: 'z', checked: true }];
    await settle(group);
    expect(group.value).toEqual(['y', 'z']);
    expect(group.shadowRoot!.querySelectorAll('pf-checkbox')).toHaveLength(3);
  });

  it('shows error-text only while invalid', async () => {
    document.body.innerHTML = `<pf-checkbox-group label="T" error-text="Pick one"></pf-checkbox-group>`;
    const group = document.querySelector<PfCheckboxGroup>('pf-checkbox-group')!;
    await settle(group);
    expect(group.shadowRoot!.querySelector('.error')).toBeNull();
    group.invalid = true;
    await settle(group);
    expect(group.shadowRoot!.querySelector('.error')!.textContent).toBe('Pick one');
  });
});

describe('pf-radio-group', () => {
  it('checks the radio matching its value and makes it the Tab stop', async () => {
    document.body.innerHTML = `<pf-radio-group label="P" value="b"><pf-radio value="a"></pf-radio><pf-radio value="b"></pf-radio></pf-radio-group>`;
    const group = document.querySelector<PfRadioGroup>('pf-radio-group')!;
    const radios = [...document.querySelectorAll<PfRadio>('pf-radio')];
    await settle(group, ...radios);
    expect(radios.map((r) => [r.checked, r.focusable])).toEqual([[false, false], [true, true]]);
    group.value = '';
    await settle(group, ...radios);
    expect(radios.map((r) => [r.checked, r.focusable])).toEqual([[false, true], [false, false]]);
  });

  it('passes disabled and readonly to its radios without touching their own', async () => {
    document.body.innerHTML = `<pf-radio-group label="P" readonly><pf-radio value="a" disabled></pf-radio><pf-radio value="b"></pf-radio></pf-radio-group>`;
    const group = document.querySelector<PfRadioGroup>('pf-radio-group')!;
    const [a, b] = [...document.querySelectorAll<PfRadio>('pf-radio')];
    await settle(group, a, b);
    expect(b.isReadonly).toBe(true);
    expect(b.readonly).toBe(false);
    group.readonly = false;
    await settle(group);
    expect(b.isReadonly).toBe(false);
    expect(a.isDisabled).toBe(true);
  });
});

describe('pf-toggle-switch', () => {
  it('is a switch that fires pf-change with its state', async () => {
    document.body.innerHTML = `<pf-toggle-switch label="Wi-Fi"></pf-toggle-switch>`;
    const toggle = document.querySelector<PfToggleSwitch>('pf-toggle-switch')!;
    await settle(toggle);
    const input = toggle.shadowRoot!.querySelector('input')!;
    expect(input.getAttribute('role')).toBe('switch');
    const details: unknown[] = [];
    toggle.addEventListener('pf-change', (e) => details.push((e as CustomEvent).detail));
    input.checked = true;
    input.dispatchEvent(new Event('change'));
    expect(toggle.checked).toBe(true);
    expect(details).toEqual([{ checked: true }]);
  });
});
