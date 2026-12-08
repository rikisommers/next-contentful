import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import Popover from '../../components/base/popover';
import '../../elements/components/pf-ticker';
import '../../elements/components/pf-popover';
import type { PfTicker } from '../../elements/components/pf-ticker';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const parse = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
};

const tickerSettle = (el: PfTicker) => act(async () => { await el.updateComplete; await el.updateComplete; });

describe('pf-ticker', () => {
  it('keeps the text in the server HTML as the tag\'s content', () => {
    expect(renderToString(<pf-ticker speed={12} repetitions={3}>Get in touch</pf-ticker>)).toBe(
      '<pf-ticker speed="12" repetitions="3">Get in touch</pf-ticker>',
    );
  });

  it('reads the text once and scrolls hidden copies at its speed', async () => {
    document.body.innerHTML = '<pf-ticker speed="12" repetitions="3">Get in touch</pf-ticker>';
    const el = document.querySelector('pf-ticker') as PfTicker;
    await tickerSettle(el);
    const root = el.shadowRoot!;
    const track = root.querySelector<HTMLElement>('[part="track"]')!;
    expect(track.getAttribute('aria-hidden')).toBe('true');
    expect(track.style.animationDuration).toBe('12s');
    expect(track.querySelectorAll('.group')).toHaveLength(2);
    expect(track.querySelectorAll('[part="item"]')).toHaveLength(6);
    expect(track.querySelector('[part="item"]')!.textContent).toBe('Get in touch');
    expect(root.querySelector('.label slot')).not.toBeNull();
  });

  it('pauses and resumes from its button, keeping aria-pressed in step', async () => {
    document.body.innerHTML = '<pf-ticker>Hello</pf-ticker>';
    const el = document.querySelector('pf-ticker') as PfTicker;
    await tickerSettle(el);
    const button = () => el.shadowRoot!.querySelector<HTMLButtonElement>('[part="toggle"]')!;
    const onToggle = vi.fn();
    el.addEventListener('pf-toggle', onToggle);
    button().click();
    await tickerSettle(el);
    expect(el.hasAttribute('paused')).toBe(true);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(el.shadowRoot!.querySelector('[part="track"]')!.classList.contains('paused')).toBe(true);
    expect(onToggle.mock.calls[0][0].detail).toEqual({ paused: true });
    button().click();
    await tickerSettle(el);
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });
});

describe('Popover', () => {
  it('server-renders a native popover the browser can open without JavaScript', () => {
    const dom = parse(renderToString(<Popover label="Kitchen" trigger={<span />}>Kitchen bench</Popover>));
    const button = dom.querySelector('button.pf-popover__trigger')!;
    const panel = dom.querySelector('.pf-popover')!;
    expect(button.getAttribute('aria-label')).toBe('Kitchen');
    expect(button.getAttribute('popovertarget')).toBe(panel.id);
    expect(panel.getAttribute('popover')).toBe('auto');
    expect(panel.classList.contains('pf-popover--right')).toBe(true);
    // Each instance gets its own anchor name, so buttons and popovers pair up.
    const anchor = (dom.querySelector('pf-popover') as HTMLElement).style.getPropertyValue('--pf-anchor');
    expect(anchor).toBe(`--${panel.id}`);
  });
});

describe('pf-popover', () => {
  /** happy-dom has no popover API: stand in for it. */
  const mount = (hover = true) => {
    document.body.innerHTML = renderToString(
      <Popover label="Kitchen" trigger={<span />} hover={hover}>
        Kitchen bench
      </Popover>
    );
    const el = document.querySelector('pf-popover')!;
    const button = el.querySelector('button')!;
    const panel = el.querySelector<HTMLElement>('[popover]')!;
    let open = false;
    panel.showPopover = vi.fn(() => void (open = true));
    panel.hidePopover = vi.fn(() => void (open = false));
    const matches = panel.matches.bind(panel);
    panel.matches = (selector: string) => (selector === ':popover-open' ? open : matches(selector));
    return { el, button, panel, isOpen: () => open };
  };

  const pointer = (type: string, target: Element, relatedTarget: Element | null = null) =>
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', relatedTarget }));

  it('opens on hover after a short delay and closes after leaving', () => {
    vi.useFakeTimers();
    const { button, isOpen } = mount();
    pointer('pointerover', button);
    expect(isOpen()).toBe(false);
    vi.advanceTimersByTime(100);
    expect(isOpen()).toBe(true);

    pointer('pointerout', button, document.body);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(false);
  });

  it('stays open while the pointer moves from the button onto the popover', () => {
    vi.useFakeTimers();
    const { button, panel, isOpen } = mount();
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    pointer('pointerout', button, panel);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(true);
  });

  it('keeps a hover-opened popover open when the button is clicked', () => {
    vi.useFakeTimers();
    const { button, isOpen } = mount();
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    button.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true); // stops the native toggle closing it
    pointer('pointerout', button, document.body);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(true);
  });

  it('ignores hover unless asked, and ignores touch', () => {
    vi.useFakeTimers();
    const { button, isOpen } = mount(false);
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    expect(isOpen()).toBe(false);

    const second = mount(true);
    second.button.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' }));
    vi.advanceTimersByTime(100);
    expect(second.isOpen()).toBe(false);
  });
});
