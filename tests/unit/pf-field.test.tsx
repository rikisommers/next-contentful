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
    expect(input.closest('label')!.textContent).toContain('Volume');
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
    expect(inputOf(host).closest('label')!.textContent).toContain('Hidden');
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
