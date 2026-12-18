import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render, act } from '@testing-library/react';
import '../../elements/components/pf-button';
import type { PfButton } from '../../elements/components/pf-button';
import { linkProps } from '../../components/utils/links';
import { setSoundPlayer } from '../../elements/components/sound';

// The library plays sounds only through the player the host registers.
const playSound = vi.fn();
setSoundPlayer(playSound);

afterEach(() => {
  document.body.replaceChildren();
  playSound.mockClear();
});

const settle = () =>
  act(async () => {
    await Promise.all([...document.querySelectorAll<PfButton>('pf-button')].map((el) => el.updateComplete));
  });
const controlOf = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('.control')!;
// Theme variables go on the element itself: happy-dom doesn't inherit custom properties (browsers do).
const AUDIO = '--audio-enabled: true; --audio-volume: 0.4; --audio-primary-button: plink';

async function mount(html: string) {
  document.body.innerHTML = html;
  await settle();
  return document.querySelector<PfButton>('pf-button')!;
}

describe('pf-button', () => {
  it('server-renders the tag and its label, so the text is in the HTML before any JavaScript', () => {
    const html = renderToString(
      <pf-button mode="link" {...linkProps('/contact')} variant="primary" effect="wipe">Get in touch</pf-button>,
    );
    expect(html).toBe('<pf-button mode="link" href="/contact" variant="primary" effect="wipe">Get in touch</pf-button>');
  });

  it('renders a native button by default, never submitting a form by accident', async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    document.body.innerHTML = '<form><pf-button variant="primary">Save</pf-button></form>';
    document.querySelector('form')!.addEventListener('submit', onSubmit);
    await settle();
    const host = document.querySelector<PfButton>('pf-button')!;
    const control = controlOf(host);
    expect(control.tagName).toBe('BUTTON');
    expect(control.getAttribute('type')).toBe('button');
    control.click();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('swaps to a link template with mode="link"', async () => {
    const host = await mount('<pf-button mode="link" href="https://example.test" target="_blank" rel="noopener">Out</pf-button>');
    const control = controlOf(host);
    expect(control.tagName).toBe('A');
    expect(control.getAttribute('href')).toBe('https://example.test');
    expect(control.getAttribute('target')).toBe('_blank');
    expect(control.getAttribute('rel')).toBe('noopener');
    host.mode = 'button';
    await settle();
    expect(controlOf(host).tagName).toBe('BUTTON');
  });

  it('with navigation="router", offers same-site link clicks to the app as a cancelable pf-navigate', async () => {
    const host = await mount('<pf-button mode="link" navigation="router" href="/work?x=1#top">Work</pf-button>');
    const seen: string[] = [];
    document.addEventListener('pf-navigate', (e) => {
      seen.push((e as CustomEvent<{ href: string }>).detail.href);
      e.preventDefault();
    }, { once: true });
    const click = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, button: 0 });
    controlOf(host).dispatchEvent(click);
    expect(seen).toEqual(['/work?x=1#top']);
    expect(click.defaultPrevented).toBe(true);
  });

  it('leaves other sites, new tabs and modified clicks to the browser', async () => {
    const onNavigate = vi.fn();
    const stay = (e: Event) => e.preventDefault(); // the test DOM would really follow the link
    document.addEventListener('pf-navigate', onNavigate);
    document.addEventListener('click', stay);
    for (const markup of [
      '<pf-button mode="link" navigation="router" href="https://elsewhere.test/">X</pf-button>',
      '<pf-button mode="link" navigation="router" href="/work" target="_blank">X</pf-button>',
      '<pf-button mode="link" href="/work">X (browser, the default)</pf-button>',
    ]) {
      const host = await mount(markup);
      controlOf(host).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    }
    const host = await mount('<pf-button mode="link" navigation="router" href="/work">X</pf-button>');
    controlOf(host).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, metaKey: true }));
    expect(onNavigate).not.toHaveBeenCalled();
    document.removeEventListener('pf-navigate', onNavigate);
    document.removeEventListener('click', stay);
  });

  it('a disabled link has no href, and a disabled button stops the click reaching the page', async () => {
    const link = await mount('<pf-button mode="link" href="/work" disabled>Work</pf-button>');
    expect(controlOf(link).hasAttribute('href')).toBe(false);
    expect(controlOf(link).getAttribute('aria-disabled')).toBe('true');
    document.body.replaceChildren();
    const onClick = vi.fn();
    const { container } = render(<pf-button disabled onClick={onClick}>No</pf-button>);
    await settle();
    container.querySelector<PfButton>('pf-button')!.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('names an icon-only button with label, and hides icons from assistive technology', async () => {
    const host = await mount('<pf-button label="Switch theme"><svg slot="icon"></svg></pf-button>');
    const control = controlOf(host);
    expect(control.getAttribute('aria-label')).toBe('Switch theme');
    const icon = host.shadowRoot!.querySelector('.icon')!;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.hasAttribute('hidden')).toBe(false);
    expect(host.shadowRoot!.querySelector('.icon-after')!.hasAttribute('hidden')).toBe(true);
  });

  it('moves ARIA state from the tag to the control', async () => {
    const host = await mount('<pf-button aria-expanded="false">Menu</pf-button>');
    expect(host.hasAttribute('aria-expanded')).toBe(false);
    expect(controlOf(host).getAttribute('aria-expanded')).toBe('false');
    host.setAttribute('aria-expanded', 'true');
    await settle();
    expect(host.hasAttribute('aria-expanded')).toBe(false);
    expect(controlOf(host).getAttribute('aria-expanded')).toBe('true');
  });

  it('plays the theme sound from its CSS variables, or its own, and stays silent when disabled or without a player', async () => {
    controlOf(await mount(`<pf-button style="${AUDIO}">Go</pf-button>`)).click();
    expect(playSound).toHaveBeenLastCalledWith('plink', 0.4);
    controlOf(await mount(`<pf-button sound="drip" style="${AUDIO}">Go</pf-button>`)).click();
    expect(playSound).toHaveBeenLastCalledWith('drip', 0.4);
    playSound.mockClear();
    controlOf(await mount('<pf-button>Go</pf-button>')).click();
    (await mount(`<pf-button disabled style="${AUDIO}">Go</pf-button>`)).click();
    setSoundPlayer(null);
    controlOf(await mount(`<pf-button style="${AUDIO}">Go</pf-button>`)).click();
    setSoundPlayer(playSound);
    expect(playSound).not.toHaveBeenCalled();
  });
});

describe('pf-button, more', () => {
  it('in-progress: a spinner, aria-busy, presses ignored, held for spinner-delay once cleared', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    try {
      const el = await mount('<pf-button in-progress spinner-delay="500">Save</pf-button>');
      const onClick = vi.fn();
      el.addEventListener('click', onClick);
      const control = controlOf(el);
      expect(el.shadowRoot!.querySelector('[part="spinner"]')).not.toBeNull();
      expect(control.getAttribute('aria-busy')).toBe('true');
      control.click();
      expect(onClick).not.toHaveBeenCalled();
      vi.advanceTimersByTime(200);
      el.inProgress = false;
      await settle();
      // 300 ms of the 500 left: still spinning.
      expect(el.shadowRoot!.querySelector('[part="spinner"]')).not.toBeNull();
      await act(async () => { vi.advanceTimersByTime(300); await el.updateComplete; });
      expect(el.shadowRoot!.querySelector('[part="spinner"]')).toBeNull();
      expect(controlOf(el).hasAttribute('aria-busy')).toBe(false);
      controlOf(el).click();
      expect(onClick).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a spinner shown long enough goes at once; set again it stays', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    try {
      const el = await mount('<pf-button in-progress spinner-delay="100">Save</pf-button>');
      vi.advanceTimersByTime(150);
      el.inProgress = false;
      await settle();
      expect(el.shadowRoot!.querySelector('[part="spinner"]')).toBeNull();
      el.inProgress = true;
      await settle();
      expect(el.shadowRoot!.querySelector('[part="spinner"]')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reflects the destructive variant and the appearance', async () => {
    const el = await mount('<pf-button variant="destructive" appearance="outline">Delete</pf-button>');
    expect(el.getAttribute('variant')).toBe('destructive');
    expect(el.getAttribute('appearance')).toBe('outline');
    const plain = await mount('<pf-button>Plain</pf-button>');
    expect(plain.getAttribute('appearance')).toBe('solid');
  });
});
