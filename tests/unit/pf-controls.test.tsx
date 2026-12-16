import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-grid-picker';
import '../../elements/components/pf-joystick';
import { nextIndex } from '../../elements/components/keys';
import { clampPosition } from '../../elements/components/pf-joystick';
import type { PfGridPicker } from '../../elements/components/pf-grid-picker';
import { positionChoice, PositionPicker } from '../../utils/theme-editor/position';
import JoystickInput, { type JoystickPosition } from '../../components/base/form/joystick-input';

afterEach(() => document.body.replaceChildren());

describe('nextIndex', () => {
  it('steps and wraps in a row', () => {
    expect(nextIndex('ArrowRight', 2, 3)).toBe(0);
    expect(nextIndex('ArrowLeft', 0, 3)).toBe(2);
    expect(nextIndex('End', 0, 3)).toBe(2);
    expect(nextIndex('Enter', 0, 3)).toBeNull();
  });

  it('moves in two dimensions in a grid and stops at the edges', () => {
    // 3 x 3: 0 1 2 / 3 4 5 / 6 7 8
    expect(nextIndex('ArrowDown', 4, 9, { cols: 3 })).toBe(7);
    expect(nextIndex('ArrowUp', 1, 9, { cols: 3 })).toBe(1);
    expect(nextIndex('ArrowRight', 5, 9, { cols: 3 })).toBe(5);
    expect(nextIndex('Home', 5, 9, { cols: 3 })).toBe(3);
    expect(nextIndex('End', 3, 9, { cols: 3, ctrl: true })).toBe(8);
  });
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 2; i++) {
      await Promise.all([...document.querySelectorAll<PfGridPicker>('pf-grid-picker')].map((el) => el.updateComplete));
    }
  });
const radios = (host: Element) => [...host.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
const named = (host: Element, name: string) => radios(host).find((r) => r.getAttribute('aria-label') === name)!;

describe('pf-grid-picker', () => {
  it('renders a named radio group with one Tab stop and the dot at the selection', async () => {
    document.body.innerHTML = '<pf-grid-picker label="Position" cols="3" rows="2" value="1-2"></pf-grid-picker>';
    await settle();
    const host = document.querySelector<PfGridPicker>('pf-grid-picker')!;
    const group = host.shadowRoot!.querySelector<HTMLElement>('[role="radiogroup"]')!;
    expect(host.shadowRoot!.getElementById(group.getAttribute('aria-labelledby')!)!.textContent).toContain('Position');
    expect(radios(host)).toHaveLength(6);
    expect(radios(host).filter((r) => r.tabIndex === 0)).toEqual([named(host, 'Row 2, column 3')]);
    expect(named(host, 'Row 2, column 3').getAttribute('aria-checked')).toBe('true');
    expect(group.style.getPropertyValue('--row')).toBe('1');
    expect(group.style.getPropertyValue('--col')).toBe('2');
    expect(host.shadowRoot!.querySelector('.indicator')).not.toBeNull();
  });

  it('moves with the arrow keys in two dimensions and fires pf-change', async () => {
    document.body.innerHTML = '<pf-grid-picker label="Position" cols="2" rows="2" value="0-0"></pf-grid-picker>';
    await settle();
    const host = document.querySelector<PfGridPicker>('pf-grid-picker')!;
    const onChange = vi.fn();
    host.addEventListener('pf-change', (e) => onChange((e as CustomEvent).detail.value));
    fireEvent.keyDown(named(host, 'Row 1, column 1'), { key: 'ArrowDown' });
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('1-0');
    expect(host.value).toBe('1-0');
    expect(host.shadowRoot!.activeElement).toBe(named(host, 'Row 2, column 1'));
    named(host, 'Row 1, column 2').click();
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('0-1');
    host.value = '1-1'; // from the page: no event
    await settle();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('offers only the listed cells, tints highlighted ones and shows a legend', async () => {
    document.body.innerHTML = `<pf-grid-picker label="Hero" cols="3" rows="1" options="0-0,0-2 5-5"
      highlights='[{"name":"Text","color":"#3b82f6","cells":["0-2"],"detail":"1×1"}]'></pf-grid-picker>`;
    await settle();
    const host = document.querySelector<PfGridPicker>('pf-grid-picker')!;
    expect(radios(host).map((r) => r.getAttribute('aria-label'))).toEqual(['Row 1, column 1', 'Row 1, column 3 (Text span)']);
    expect(named(host, 'Row 1, column 3 (Text span)').classList.contains('tinted')).toBe(true);
    expect(host.shadowRoot!.querySelector('[part="legend"]')!.textContent).toContain('Text (1×1)');
    host.disabled = true;
    await settle();
    expect(radios(host).every((r) => r.disabled)).toBe(true);
  });
});

describe('theme editor position picker', () => {
  it('maps object keys and values to cells, the selection and the rows used', () => {
    const choice = positionChoice({ center: '1-1', '0-0': '0-0', '0-1': '0-1', '1-1': '1-1', '5-5': 'x' }, 'center', 2, 2);
    expect(choice).toEqual({ cells: ['0-0', '0-1', '1-1'], selected: '1-1', rows: 2 });
  });

  it('reports picks from the tag to React', async () => {
    const onChange = vi.fn();
    function Harness() {
      const [v, setV] = useState('0-0');
      return <PositionPicker label="Text position" value={v} options={['0-0', '0-1', '1-0', '1-1']} cols={2} onChange={(p) => { onChange(p); setV(p); }} />;
    }
    render(<Harness />);
    await settle();
    const host = document.querySelector<PfGridPicker>('pf-grid-picker')!;
    expect(host.rows).toBe(2);
    named(host, 'Row 2, column 2').click();
    await settle();
    expect(onChange).toHaveBeenCalledWith('1-1');
    expect(named(host, 'Row 2, column 2').getAttribute('aria-checked')).toBe('true');
  });
});

describe('JoystickInput', () => {
  it('reports arrow-key moves, clamped, with Shift for bigger steps', () => {
    const onChange = vi.fn();
    function Harness() {
      const [v, setV] = useState<JoystickPosition>({ x: 95, y: 50 });
      return <JoystickInput label="Gradient" value={v} onChange={(p) => { onChange(p); setV(p); }} />;
    }
    render(<Harness />);
    const pad = screen.getByRole('slider', { name: 'Gradient' });
    expect(pad).toHaveAttribute('aria-valuetext', 'X 95%, Y 50%');
    fireEvent.keyDown(pad, { key: 'ArrowRight', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith({ x: 100, y: 50 });
    fireEvent.keyDown(pad, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith({ x: 100, y: 49 });
    expect(pad).toHaveAttribute('aria-valuetext', 'X 100%, Y 49%');
    expect(pad.style.getPropertyValue('--y')).toBe('49%');
  });

  it('clamps and rounds positions', () => {
    expect(clampPosition({ x: -3, y: 100.6 })).toEqual({ x: 0, y: 100 });
  });
});
