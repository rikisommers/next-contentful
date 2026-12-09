import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import SelectInput from '../../components/base/form/select-input';
import PositionInput from '../../components/base/form/position-input';
import ErrorBoundary from '../../components/base/error-boundary';

describe('SelectInput', () => {
  it('accepts plain strings and value/label pairs, including empty values', () => {
    const onChange = vi.fn();
    render(
      <SelectInput
        label="Size"
        value="md"
        options={['sm', { value: 'md', label: 'Medium' }, { value: '', label: 'None' }]}
        onChange={onChange}
      />,
    );
    const options = screen.getAllByRole('option') as HTMLOptionElement[];
    expect(options.map((o) => [o.value, o.textContent])).toEqual([
      ['sm', 'sm'],
      ['md', 'Medium'],
      ['', 'None'],
    ]);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'sm' } });
    expect(onChange).toHaveBeenCalledWith('sm');
  });
});

describe('PositionInput', () => {
  it('reports the clicked grid cell', () => {
    const onChange = vi.fn();
    render(<PositionInput value="0-0" options={['0-0', '0-1', '1-0', '1-1']} gridCols={2} onChange={onChange} />);
    expect(screen.getByRole('radio', { name: 'Row 1, column 1' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Row 2, column 2' }));
    expect(onChange).toHaveBeenCalledWith('1-1');
  });
});

describe('ErrorBoundary', () => {
  it('renders the fallback when a child throws', () => {
    const Boom = () => {
      throw new Error('boom');
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<p>Fallback</p>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Fallback')).toBeTruthy();
    spy.mockRestore();
  });
});
