import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import ErrorBoundary from '../../components/base/error-boundary';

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
