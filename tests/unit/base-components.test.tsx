import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import Close from '../../components/base/close';
import Button from '../../components/base/button/button';
import SelectInput from '../../components/base/form/select-input';
import PositionInput from '../../components/base/form/position-input';
import ErrorBoundary from '../../components/base/error-boundary';

describe('Close', () => {
  it('is a labelled button that calls onClick', () => {
    const onClick = vi.fn();
    render(<Close onClick={onClick} aria-label="Close dialog" />);
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('Button', () => {
  it('is a keyboard-reachable button that does not submit forms', () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button aria-label="Close theme editor" onClick={onClick}>
          <svg aria-hidden="true" />
        </Button>
      </form>,
    );
    const button = screen.getByRole('button', { name: 'Close theme editor' });
    expect(button).toHaveAttribute('type', 'button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('renders a link, not a button inside a link, when given href', () => {
    render(<Button href="/work" label="See the work" />);
    expect(screen.getByRole('link', { name: 'See the work' })).toHaveAttribute('href', '/work');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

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
