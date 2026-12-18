import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import '../../elements/components/pf-slider';
import { rangeProgress } from '../../elements/components/pf-slider-progress';
import type { PfSlider } from '../../elements/components/pf-slider';
import TextInput from '../../components/base/form/TextInput';
import CheckboxInput from '../../components/base/form/checkbox-input';
import ColorInput from '../../components/base/form/color-input';

afterEach(() => document.body.replaceChildren());

describe('rangeProgress', () => {
  it('is the value between min and max, clamped', () => {
    expect(rangeProgress({ value: '25', min: '0', max: '100' })).toBe('25%');
    expect(rangeProgress({ value: '1', min: '0', max: '3' })).toBe('33.33%');
    expect(rangeProgress({ value: '9', min: '0', max: '5' })).toBe('100%');
    expect(rangeProgress({ value: '5', min: '5', max: '5' })).toBe('0%');
  });
});

describe('form inputs', () => {
  it('render pf-field markup: a label naming a native control', () => {
    render(
      <>
        <TextInput label="Name" value="A" onChange={() => {}} />
        <CheckboxInput label="Audio" checked onChange={() => {}} />
        <ColorInput label="Accent" value="#112233" onChange={() => {}} />
      </>
    );
    for (const control of [screen.getByRole('textbox', { name: 'Name' }), screen.getByRole('checkbox', { name: 'Audio' }), screen.getByLabelText('Accent')]) {
      expect(control).toHaveClass('pf-field__control');
      expect(control.closest('label')).toHaveClass('pf-field');
    }
  });
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 2; i++) {
      await Promise.all([...document.querySelectorAll<PfSlider>('pf-slider')].map((el) => el.updateComplete));
    }
  });
const inputOf = (host: Element) => host.shadowRoot!.querySelector('input')!;

describe('pf-slider', () => {
  it('renders a named native range input with its fill and value', async () => {
    document.body.innerHTML = `<pf-slider label="Volume" min="0" max="60" value="30" suffix="px"></pf-slider>`;
    await settle();
    const host = document.querySelector<PfSlider>('pf-slider')!;
    const input = inputOf(host);
    expect(input.type).toBe('range');
    expect(input.labels![0].textContent).toContain('Volume');
    expect(input.value).toBe('30');
    expect(input.style.getPropertyValue('--pf-progress')).toBe('50%');
    expect(host.shadowRoot!.querySelector('[part="value"]')!.textContent).toBe('30px');
    expect(input.getAttribute('aria-valuetext')).toBe('30px');
  });

  it('fires pf-change while it moves, not the native input event', async () => {
    document.body.innerHTML = `<pf-slider label="V" min="0" max="20" value="10"></pf-slider>`;
    await settle();
    const host = document.querySelector<PfSlider>('pf-slider')!;
    const changes: number[] = [];
    const native = vi.fn();
    host.addEventListener('pf-change', (e) => changes.push((e as CustomEvent<{ value: number }>).detail.value));
    host.addEventListener('input', native);
    const input = inputOf(host);
    input.value = '15';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await settle();
    expect(changes).toEqual([15]);
    expect(native).not.toHaveBeenCalled();
    expect(host.value).toBe(15);
    expect(input.style.getPropertyValue('--pf-progress')).toBe('75%');
    expect(host.shadowRoot!.querySelector('[part="value"]')!.textContent).toBe('15');
  });

  it('follows the page: value set by React shows, clamped, without firing pf-change', async () => {
    let set: (n: number) => void = () => {};
    const onChange = vi.fn();
    function Harness() {
      const [v, setV] = useState(10);
      set = setV;
      return <pf-slider label="Volume" value={v} min={0} max={20} onpf-change={(e: CustomEvent<{ value: number }>) => { onChange(); setV(e.detail.value); }} />;
    }
    render(<Harness />);
    await settle();
    const host = document.querySelector<PfSlider>('pf-slider')!;
    const input = inputOf(host);
    input.value = '12';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await settle();
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => set(4)); // e.g. switching theme
    await settle();
    expect(input.value).toBe('4');
    expect(input.style.getPropertyValue('--pf-progress')).toBe('20%');
    act(() => set(99));
    await settle();
    expect(host.value).toBe(20);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('disables the input and hides the label visually but keeps it', async () => {
    document.body.innerHTML = `<pf-slider label="Hidden" hide-label disabled value="5"></pf-slider>`;
    await settle();
    const host = document.querySelector<PfSlider>('pf-slider')!;
    expect(inputOf(host).disabled).toBe(true);
    expect(inputOf(host).labels![0].textContent).toContain('Hidden');
  });
});

describe('pf-slider steps', () => {
  it('snaps a value set by the page to the step, as the native input does', async () => {
    document.body.innerHTML = `<pf-slider label="S" min="0" max="2" step="0.1" value="1.04"></pf-slider><pf-slider label="T" step="5" value="42"></pf-slider>`;
    await settle();
    const [a, b] = [...document.querySelectorAll<PfSlider>('pf-slider')];
    expect(a.value).toBe(1);
    expect(b.value).toBe(40);
    expect(b.shadowRoot!.querySelector('[part="value"]')!.textContent).toBe('40');
  });
});

describe('pf-slider as a form field', () => {
  const mount = async (markup: string) => {
    document.body.innerHTML = markup;
    await settle();
    return document.querySelector<PfSlider>('pf-slider')!;
  };
  const part = (host: PfSlider, name: string) => host.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);

  it('shows hint, warning and error text, describes the input with them, and marks required', async () => {
    const host = await mount(`<pf-slider label="Volume" required hint-text="Hint" warning-text="Loud" error-text="Too high" value="5"></pf-slider>`);
    expect(part(host, 'hint')!.textContent).toBe('Hint');
    expect(part(host, 'warning')!.textContent).toBe('Loud');
    expect(part(host, 'error')).toBeNull();
    expect(host.shadowRoot!.querySelector('.required')).not.toBeNull();
    host.invalid = true;
    await settle();
    expect(part(host, 'error')!.textContent).toBe('Too high');
    const input = inputOf(host);
    expect(input.getAttribute('aria-describedby')).toBe('hint warning error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('an info button with a tooltip sits by the label', async () => {
    const host = await mount(`<pf-slider label="Volume" info-text="How loud"></pf-slider>`);
    expect(part(host, 'info')!.getAttribute('aria-label')).toBe('More information');
    expect(host.shadowRoot!.querySelector('pf-tooltip')!.textContent).toContain('How loud');
  });

  it('readonly keeps the value when the range is moved', async () => {
    const host = await mount(`<pf-slider label="V" readonly value="5"></pf-slider>`);
    const changes = vi.fn();
    host.addEventListener('pf-change', changes);
    const input = inputOf(host);
    expect(input.getAttribute('aria-readonly')).toBe('true');
    input.value = '9';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(host.value).toBe(5);
    expect(input.value).toBe('5');
    expect(changes).not.toHaveBeenCalled();
  });

  it('decimal-places rounds the value; a finer step keeps its own decimals', async () => {
    const host = await mount(`<pf-slider label="V" step="0.001" decimal-places="1" value="1.2345"></pf-slider>`);
    expect(host.value).toBe(1.235);
    host.step = 0.01;
    host.decimalPlaces = 1;
    host.value = 1.26;
    await settle();
    expect(host.value).toBe(1.26);
    host.step = 1;
    host.decimalPlaces = 0;
    host.value = 3.6;
    await settle();
    expect(host.value).toBe(4);
  });

  it('min and max labels and ticks, only when asked; ticks only up to 100 steps', async () => {
    const host = await mount(`<pf-slider label="V" min="0" max="10" step="2"></pf-slider>`);
    expect(part(host, 'minmax')).toBeNull();
    expect(part(host, 'ticks')).toBeNull();
    host.showMinmax = true;
    host.ticks = true;
    await settle();
    expect(part(host, 'minmax')!.textContent).toBe('010');
    expect(part(host, 'ticks')!.style.getPropertyValue('--_steps')).toBe('5');
    host.max = 1000;
    host.step = 1;
    await settle();
    expect(part(host, 'ticks')).toBeNull();
  });

  it('a number field types the value: whole numbers in range apply, others wait for change and are clamped', async () => {
    const host = await mount(`<pf-slider label="V" min="0" max="50" value="10" number-input></pf-slider>`);
    const changes: number[] = [];
    host.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail.value));
    const number = part(host, 'number') as HTMLInputElement;
    expect(part(host, 'value')).toBeNull();
    expect(number.getAttribute('aria-labelledby')).toBe('label');
    number.value = '20';
    number.dispatchEvent(new Event('input'));
    await settle();
    expect(host.value).toBe(20);
    number.value = '80';
    number.dispatchEvent(new Event('input'));
    await settle();
    expect(host.value).toBe(20);
    number.dispatchEvent(new Event('change'));
    await settle();
    expect(host.value).toBe(50);
    expect(number.value).toBe('50');
    number.value = '';
    number.dispatchEvent(new Event('change'));
    await settle();
    expect(number.value).toBe('50');
    expect(changes).toEqual([20, 50]);
  });
});
