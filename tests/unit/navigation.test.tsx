import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import '../../elements/components/pf-button';
import type { PfButton } from '../../elements/components/pf-button';
import { DEFAULT_THEME } from '../../utils/themes/config/default-theme';

const updateTheme = vi.fn();
vi.mock('../../components/context/themeContext', async (original) => ({
  ...(await original<object>()),
  useThemeContext: () => ({ currentTheme: DEFAULT_THEME, updateTheme, isThemeDialogOpen: false }),
}));
vi.mock('next/router', () => ({ useRouter: () => ({ asPath: '/', pathname: '/', events: { on: vi.fn(), off: vi.fn() } }) }));

import Navigation from '../../components/navigation/primary-navigation';

describe('Navigation', () => {
  it('switches theme from an icon-only pf-button', async () => {
    render(<Navigation data={[]} title="Site" />);
    const host = [...document.querySelectorAll<PfButton>('pf-button')].find((b) => b.label === 'Switch theme')!;
    await act(async () => {
      await host.updateComplete;
    });
    const control = host.shadowRoot!.querySelector('button')!;
    expect(control.getAttribute('aria-label')).toBe('Switch theme');
    expect(host.querySelector(':scope > svg[slot="icon"]')).not.toBeNull();
    // happy-dom doesn't retarget a click from inside the shadow root to the host for React (browsers do).
    host.click();
    expect(updateTheme).toHaveBeenCalledTimes(1);
  });
});
