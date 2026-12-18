import { afterEach, describe, it, expect } from 'vitest';
import '../../elements/components/pf-icon';
import type { PfIcon } from '../../elements/components/pf-icon';
import { BASE_ICONS, getIcon, registerIcon, registerIcons } from '../../elements/components/icons';

afterEach(() => document.body.replaceChildren());

const mount = async (markup: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector('pf-icon') as PfIcon;
  await el.updateComplete;
  return { el, svg: () => el.shadowRoot!.querySelector('svg') };
};

describe('icons registry', () => {
  it('reads the viewBox and the inner markup, or a width and height, or assumes 16', () => {
    registerIcon('a', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24"/></svg>');
    expect(getIcon('a')).toEqual({ viewBox: '0 0 24 24', body: '<path d="M0 0h24"/>' });
    registerIcon('b', '<svg width="20" height="10"><path d="M0 0"/></svg>');
    expect(getIcon('b')!.viewBox).toBe('0 0 20 10');
    registerIcon('c', '<circle cx="8" cy="8" r="4"/>');
    expect(getIcon('c')).toEqual({ viewBox: '0 0 16 16', body: '<circle cx="8" cy="8" r="4"/>' });
  });
});

describe('pf-icon', () => {
  it('draws a registered icon in the text colour, hidden from screen readers without a label', async () => {
    registerIcons(BASE_ICONS);
    const { el, svg } = await mount('<pf-icon name="search"></pf-icon>');
    expect(svg()!.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg()!.querySelector('path')).not.toBeNull();
    expect(svg()!.getAttribute('aria-hidden')).toBe('true');
    expect(svg()!.style.width).toBe('16px');
    el.label = 'Search';
    await el.updateComplete;
    expect(svg()!.getAttribute('role')).toBe('img');
    expect(svg()!.getAttribute('aria-label')).toBe('Search');
    expect(svg()!.hasAttribute('aria-hidden')).toBe(false);
  });

  it('sizes: px, CSS lengths and presets', async () => {
    const { el, svg } = await mount('<pf-icon name="check" size="20"></pf-icon>');
    registerIcons(BASE_ICONS);
    el.requestUpdate();
    await el.updateComplete;
    expect(svg()!.style.width).toBe('20px');
    el.size = '1.5rem';
    await el.updateComplete;
    expect(svg()!.style.height).toBe('1.5rem');
    el.size = 'sm';
    await el.updateComplete;
    expect(el.length).toBe('48px');
  });

  it('draws nothing for an unknown name, then the icon once it is registered', async () => {
    const { el, svg } = await mount('<pf-icon name="later"></pf-icon>');
    expect(svg()).toBeNull();
    registerIcon('later', '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>');
    await el.updateComplete;
    expect(svg()!.getAttribute('viewBox')).toBe('0 0 10 10');
  });
});
