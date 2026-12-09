import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import '../../elements/components/pf-ticker';
import '../../elements/components/pf-popover';
import type { PfTicker } from '../../elements/components/pf-ticker';
import type { PfPopover } from '../../elements/components/pf-popover';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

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

describe('pf-popover', () => {
  it('keeps the trigger and content in the server HTML', () => {
    expect(renderToString(<pf-popover label="Kitchen" hover><span slot="trigger" /><span>Kitchen bench</span></pf-popover>)).toBe(
      '<pf-popover label="Kitchen" hover=""><span slot="trigger"></span><span>Kitchen bench</span></pf-popover>',
    );
  });

  /** happy-dom has no popover API: stand in for it. */
  const mount = async (hover = true) => {
    document.body.innerHTML = `<pf-popover label="Kitchen" ${hover ? 'hover' : ''}><span slot="trigger"></span><span>Kitchen bench</span></pf-popover>`;
    const el = document.querySelector('pf-popover') as PfPopover;
    await el.updateComplete;
    const button = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="trigger"]')!;
    const panel = el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
    let open = false;
    const toggle = (state: boolean) => {
      open = state;
      panel.dispatchEvent(Object.assign(new Event('toggle'), { newState: state ? 'open' : 'closed' }));
    };
    panel.showPopover = vi.fn(() => toggle(true));
    panel.hidePopover = vi.fn(() => toggle(false));
    const matches = panel.matches.bind(panel);
    panel.matches = (selector: string) => (selector === ':popover-open' ? open : matches(selector));
    return { el, button, panel, isOpen: () => open };
  };

  const pointer = (type: string, target: Element, relatedTarget: Element | null = null) =>
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerType: 'mouse', relatedTarget }));

  it('renders a native popover button named by label, with the content slotted into the panel', async () => {
    const { button, panel } = await mount();
    expect(button.getAttribute('aria-label')).toBe('Kitchen');
    expect(button.getAttribute('popovertarget')).toBe(panel.id);
    expect(panel.getAttribute('popover')).toBe('auto');
    expect(button.querySelector('slot[name="trigger"]')).not.toBeNull();
    expect(panel.querySelector('slot:not([name])')).not.toBeNull();
  });

  it('opens on hover after a short delay, closes after leaving, and reports open', async () => {
    const { el, button, isOpen } = await mount();
    vi.useFakeTimers();
    const onToggle = vi.fn();
    el.addEventListener('pf-toggle', onToggle);
    pointer('pointerover', button);
    expect(isOpen()).toBe(false);
    vi.advanceTimersByTime(100);
    expect(isOpen()).toBe(true);
    expect(el.open).toBe(true);
    expect(onToggle.mock.calls[0][0].detail).toEqual({ open: true });
    pointer('pointerout', button, document.body);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(false);
    expect(el.open).toBe(false);
  });

  it('stays open while the pointer moves from the button onto the popover', async () => {
    const { button, panel, isOpen } = await mount();
    vi.useFakeTimers();
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    pointer('pointerout', button, panel);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(true);
  });

  it('keeps a hover-opened popover open when the button is clicked', async () => {
    const { button, isOpen } = await mount();
    vi.useFakeTimers();
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    button.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true); // stops the native toggle closing it
    pointer('pointerout', button, document.body);
    vi.advanceTimersByTime(250);
    expect(isOpen()).toBe(true);
  });

  it('ignores hover unless asked, and ignores touch', async () => {
    const { button, isOpen } = await mount(false);
    vi.useFakeTimers();
    pointer('pointerover', button);
    vi.advanceTimersByTime(100);
    expect(isOpen()).toBe(false);
    vi.useRealTimers();
    const second = await mount(true);
    vi.useFakeTimers();
    second.button.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true, pointerType: 'touch' }));
    vi.advanceTimersByTime(100);
    expect(second.isOpen()).toBe(false);
  });

  it('opens and closes when the page sets open', async () => {
    const { el, isOpen } = await mount(false);
    el.open = true;
    await el.updateComplete;
    expect(isOpen()).toBe(true);
    el.open = false;
    await el.updateComplete;
    expect(isOpen()).toBe(false);
  });
});
