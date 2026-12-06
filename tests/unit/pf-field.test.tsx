import React, { useState } from 'react';
import { afterEach, describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-slider';
import { rangeProgress } from '../../elements/components/pf-slider-progress';
import SliderInput from '../../components/base/form/slider-input';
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

  it('server-renders the slider with its fill and value, before any JavaScript', () => {
    const html = renderToString(<SliderInput label="Volume" value={30} min={0} max={60} onChange={() => {}} />);
    expect(html).toContain('<pf-slider><label class="pf-field pf-field--range">');
    expect(html).toContain('--pf-progress:50%');
    expect(html).toContain('<span class="pf-field__value" aria-hidden="true">30</span>');
  });
});

describe('pf-slider', () => {
  it('keeps the fill and readout in step in plain HTML', async () => {
    document.body.innerHTML = `<pf-slider><label class="pf-field pf-field--range"><span>V</span><span class="pf-field__value">10</span><input type="range" min="0" max="20" value="10"></label></pf-slider>`;
    await (document.querySelector('pf-slider') as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
    const input = document.querySelector('input')!;
    expect(input.style.getPropertyValue('--pf-progress')).toBe('50%');
    input.value = '15';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.style.getPropertyValue('--pf-progress')).toBe('75%');
    expect(document.querySelector('.pf-field__value')!.textContent).toBe('15');
  });

  it('leaves React in charge of the readout: later updates still show', () => {
    let set: (n: number) => void = () => {};
    function Harness() {
      const [v, setV] = useState(10);
      set = setV;
      return <SliderInput label="Volume" value={v} min={0} max={20} onChange={setV} />;
    }
    render(<Harness />);
    // Named by its label: the readout must not be a labellable element such as <output>.
    const slider = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.input(slider, { target: { value: '12' } });
    fireEvent.change(slider, { target: { value: '12' } });
    act(() => set(4)); // e.g. switching theme
    expect(document.querySelector('.pf-field__value')!.textContent).toBe('4');
    expect(slider.style.getPropertyValue('--pf-progress')).toBe('20%');
  });
});
