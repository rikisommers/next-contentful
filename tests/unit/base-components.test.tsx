import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import SelectInput from '../../components/base/form/select-input';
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
