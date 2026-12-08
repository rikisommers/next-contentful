import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DEFAULT_THEME } from '../../utils/themes/config/default-theme';

const updateTheme = vi.fn();
vi.mock('../../components/context/themeContext', async (original) => ({
  ...(await original<object>()),
  useThemeContext: () => ({ currentTheme: DEFAULT_THEME, updateTheme, isThemeDialogOpen: false }),
}));
vi.mock('next/router', () => ({ useRouter: () => ({ asPath: '/', pathname: '/', events: { on: vi.fn(), off: vi.fn() } }) }));

import Navigation from '../../components/navigation/primary-navigation';

describe('Navigation', () => {
  it('switches theme from an icon-only button', () => {
    render(<Navigation data={[]} title="Site" />);
    const button = screen.getByRole('button', { name: 'Switch theme' });
    expect(button.closest('pf-button')).not.toBeNull();
    expect(button.querySelector('.pf-button__icon svg')).not.toBeNull();
    expect(button.querySelector('.pf-button__label')).toBeNull();
    button.click();
    expect(updateTheme).toHaveBeenCalledTimes(1);
  });
});
