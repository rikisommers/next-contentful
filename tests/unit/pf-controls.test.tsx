import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '../../elements/components/pf-tabs';
import '../../elements/components/pf-grid-picker';
import '../../elements/components/pf-joystick';
import { nextIndex } from '../../elements/components/keys';
import { clampPosition } from '../../elements/components/pf-joystick';
import ButtonGroup from '../../components/base/form/button-group';
import PositionInput, { positionCells } from '../../components/base/form/position-input';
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

describe('ButtonGroup (tabs)', () => {
  const options = [
    { value: 'sm', label: 'Small', content: <p>Small controls</p> },
    { value: 'lg', label: 'Large', content: <p>Large controls</p> },
  ];

  it('is a named tab list with one panel for the selected tab', () => {
    render(<ButtonGroup label="Breakpoint" options={options} />);
    expect(screen.getByRole('tablist', { name: 'Breakpoint' })).toBeInTheDocument();
    const small = screen.getByRole('tab', { name: 'Small' });
    expect(small).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Small' })).toHaveTextContent('Small controls');
    expect(screen.getByRole('tab', { name: 'Large' })).toHaveAttribute('tabindex', '-1');
  });

  it('moves between tabs with the arrow keys', () => {
    const onChange = vi.fn();
    render(<ButtonGroup label="Breakpoint" options={options} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Small' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('lg');
    expect(screen.getByRole('tab', { name: 'Large' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Large controls');
  });
});

describe('PositionInput (grid picker)', () => {
  it('maps object keys and values to cells and the selection', () => {
    const { cells, selected } = positionCells({ center: '1-1', '0-0': '0-0', '0-1': '0-1', '1-1': '1-1', '5-5': 'x' }, 'center', 2, 2);
    expect(cells.map((c) => c.value)).toEqual(['0-0', '0-1', '1-1']);
    expect(selected).toBe('1-1');
  });

  it('is a radio group with one Tab stop, moved by the arrow keys in two dimensions', () => {
    function Harness() {
      const [v, setV] = useState('0-0');
      return <PositionInput label="Text position" value={v} gridCols={2} gridRows={2} onChange={setV} />;
    }
    render(<Harness />);
    const group = screen.getByRole('radiogroup', { name: 'Text position' });
    const radios = screen.getAllByRole('radio');
    expect(radios.filter((r) => r.tabIndex === 0)).toHaveLength(1);
    fireEvent.keyDown(radios[0], { key: 'ArrowDown' });
    expect(screen.getByRole('radio', { name: 'Row 2, column 1' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Row 2, column 1' })).toHaveFocus();
    expect(group.style.getPropertyValue('--row')).toBe('1');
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
