import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';

import Button, { buttonClasses, ButtonType, ButtonSize } from '../../components/base/button/button';
import { linkProps } from '../../components/utils/links';
import ThemeTrigger from '../../components/base/theme-trigger';
import '../../elements/components/pf-button';
import { setSoundPlayer } from '../../elements/components/sound';

// The library plays sounds only through the player the host registers.
const playSound = vi.fn();
setSoundPlayer(playSound);

afterEach(() => {
  document.body.replaceChildren();
  playSound.mockClear();
});

describe('Button markup', () => {
  it('server-renders a real, styled control inside pf-button, so it works before any JavaScript', () => {
    const html = renderToString(<Button label="Send" type={ButtonType.PRIMARY} effect="wipe" />);
    expect(html).toBe(
      '<pf-button><button type="button" class="pf-button pf-button--primary pf-button--wipe"><span class="pf-button__label">Send</span></button></pf-button>'
    );
  });

  it('renders the slots in ATUI order: icon, label, children, icon after (icons hidden from assistive technology)', () => {
    render(<Button label="Download" icon={<svg data-testid="before" />} iconAfter={<svg data-testid="after" />}><span>.zip</span></Button>);
    const button = screen.getByRole('button', { name: /^Download\s?\.zip$/ });
    expect([...button.children].map((c) => c.className || c.tagName.toLowerCase())).toEqual([
      'pf-button__icon',
      'pf-button__label',
      'span',
      'pf-button__icon-after',
    ]);
    expect(button.querySelector('.pf-button__icon')).toHaveAttribute('aria-hidden', 'true');
    expect(button.querySelector('.pf-button__icon-after')).toHaveAttribute('aria-hidden', 'true');
  });

  it('maps type, size and effect to classes, with safe defaults', () => {
    expect(buttonClasses({ type: 'nonsense', size: ButtonSize.MD })).toBe('pf-button pf-button--default');
    expect(buttonClasses({ type: ButtonType.SECONDARY, size: ButtonSize.LG, className: 'ml-2' })).toBe('pf-button pf-button--secondary pf-button--lg ml-2');
  });

  it('passes external link attributes through', () => {
    render(<Button {...linkProps('https://example.test')} label="Elsewhere" />);
    const link = screen.getByRole('link', { name: 'Elsewhere' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('ThemeTrigger', () => {
  it('is a real button named by the current theme, with a swatch in the icon slot', () => {
    render(<ThemeTrigger />);
    const button = screen.getByRole('button', { name: /switch to the next theme/ });
    expect(button.closest('pf-button')).not.toBeNull();
    expect(button.querySelector('.pf-button__icon')).not.toBeNull();
    expect(button.querySelector('.pf-button__label')?.textContent).toBeTruthy();
    // Its accessible name contains the visible label (WCAG 2.5.3).
    expect(button.getAttribute('aria-label')).toContain(button.querySelector('.pf-button__label')!.textContent!);
  });
});

describe('pf-button', () => {
  const mount = (html: string, vars = '--audio-enabled: true; --audio-volume: 0.4; --audio-primary-button: plink') => {
    // Variables go on the element itself: happy-dom doesn't inherit custom properties (browsers do).
    document.body.innerHTML = html.replace('<pf-button', `<pf-button style="${vars}"`);
    return document.body.querySelector('pf-button')!;
  };

  it('plays the theme sound from its CSS variables on click', () => {
    mount('<pf-button><button class="pf-button">Go</button></pf-button>').querySelector('button')!.click();
    expect(playSound).toHaveBeenCalledWith('plink', 0.4);
  });

  it('uses its own sound when given one', () => {
    mount('<pf-button sound="drip"><button class="pf-button">Go</button></pf-button>').querySelector('button')!.click();
    expect(playSound).toHaveBeenCalledWith('drip', 0.4);
  });

  it('stays silent without the theme, and for disabled controls', () => {
    mount('<pf-button><button class="pf-button">Go</button></pf-button>', '').querySelector('button')!.click();
    expect(playSound).not.toHaveBeenCalled();
    mount('<pf-button><a class="pf-button" aria-disabled="true">Go</a></pf-button>').querySelector('a')!.click();
    expect(playSound).not.toHaveBeenCalled();
  });

  it('stays silent when the host registers no player', () => {
    setSoundPlayer(null);
    mount('<pf-button><button class="pf-button">Go</button></pf-button>').querySelector('button')!.click();
    expect(playSound).not.toHaveBeenCalled();
    setSoundPlayer(playSound);
  });

  it('renders nothing of its own: the markup inside is untouched', async () => {
    const el = mount('<pf-button><button class="pf-button">Go</button></pf-button>') as HTMLElement & { updateComplete: Promise<unknown> };
    await el.updateComplete;
    expect(el.innerHTML).toBe('<button class="pf-button">Go</button>');
    expect(el.shadowRoot).toBeNull();
  });
});
