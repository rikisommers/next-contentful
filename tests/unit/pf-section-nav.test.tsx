import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import '../../elements/components/pf-section-nav';
import type { PfSectionNav } from '../../elements/components/pf-section-nav';
import { anchorSlug, blockSections, sectionList } from '../../lib/blocks/sections';
import type { BlockData } from '../../lib/blocks/types';

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('block sections', () => {
  const blocks: BlockData[] = [
    { type: 'hero', title: 'Big __idea__' },
    { type: 'header', title: 'Process', content: 'How we worked' },
    { type: 'article', title: 'Process' },
    { type: 'header', content: 'A statement long enough that it has to be cut short somewhere' },
    { type: 'image' },
    { type: 'list', title: 'Résultats & impact', items: [] },
    { type: 'article' },
  ];

  it('gives the blocks that start a section a unique id and a label', () => {
    expect(blockSections(blocks)).toEqual([
      null,
      { id: 'process', label: 'Process' },
      { id: 'process-2', label: 'Process' },
      { id: 'a-statement-long-enough-that-it-has-to-be-cut-short-somewhere', label: 'A statement long enough that it has to…' },
      null,
      { id: 'resultats-impact', label: 'Résultats & impact' },
      null,
    ]);
  });

  it('lists only the sections', () => {
    expect(sectionList(blocks).map((s) => s.id)).toEqual(['process', 'process-2', 'a-statement-long-enough-that-it-has-to-be-cut-short-somewhere', 'resultats-impact']);
  });

  it('slugs text in any script', () => {
    expect(anchorSlug('  Hello, World!  ')).toBe('hello-world');
    expect(anchorSlug('日本語 テスト')).toBe('日本語-テスト');
    expect(blockSections([{ type: 'article', title: '!!!' }])).toEqual([{ id: 'section', label: '!!!' }]);
  });
});

/** Places each section's top at the given offset from the top of the viewport. */
const placeSections = (tops: Record<string, number>) => {
  for (const [id, top] of Object.entries(tops)) {
    const el = document.getElementById(id)!;
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
  }
};

const settle = (el: PfSectionNav) => act(async () => { await el.updateComplete; });

const mount = async () => {
  document.body.innerHTML = `
    <pf-section-nav><a href="#one">One</a><a href="#two">Two</a><a href="#three">Three</a></pf-section-nav>
    <section id="one"></section><section id="two"></section><section id="three"></section>`;
  placeSections({ one: 500, two: 1500, three: 2500 });
  const el = document.querySelector('pf-section-nav') as PfSectionNav;
  await settle(el);
  return el;
};

const scroll = async (el: PfSectionNav) => {
  const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 0; });
  window.dispatchEvent(new Event('scroll'));
  frame.mockRestore();
  await settle(el);
};

describe('pf-section-nav', () => {
  it('keeps the links in the server HTML', () => {
    expect(renderToString(<pf-section-nav side="left"><a href="#one">One</a></pf-section-nav>)).toBe(
      '<pf-section-nav side="left"><a href="#one">One</a></pf-section-nav>',
    );
  });

  it('draws one marker per link in a named nav', async () => {
    const el = await mount();
    const nav = el.shadowRoot!.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Sections');
    expect(el.shadowRoot!.querySelectorAll('[part="marker"]')).toHaveLength(3);
  });

  it('marks the section whose top has passed the line as current', async () => {
    const el = await mount();
    const onChange = vi.fn();
    el.addEventListener('pf-change', onChange);
    const links = [...el.querySelectorAll('a')];
    expect(links.some((a) => a.hasAttribute('aria-current'))).toBe(false);

    placeSections({ one: -400, two: 100, three: 1200 });
    await scroll(el);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'location', null]);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { id: 'two' } }));
    const markers = [...el.shadowRoot!.querySelectorAll('[part="marker"]')];
    expect(markers.map((m) => m.hasAttribute('data-current'))).toEqual([false, true, false]);

    // Scrolling within the same section doesn't fire again.
    placeSections({ one: -450, two: 50, three: 1150 });
    await scroll(el);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('opens with its button, and closes on Escape, a link click or a click outside', async () => {
    const el = await mount();
    const button = el.shadowRoot!.querySelector('button')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    await settle(el);
    expect(el.open).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(el);
    expect(el.open).toBe(false);

    el.open = true;
    el.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await settle(el);
    expect(el.open).toBe(false);

    el.open = true;
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await settle(el);
    expect(el.open).toBe(false);
  });

  it('stays open for a moment after the pointer leaves, so the pointer can reach the links', async () => {
    vi.useFakeTimers();
    const el = await mount();
    const pointer = (type: string, pointerType = 'mouse') => {
      const event = new Event(type);
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      el.dispatchEvent(event);
    };
    pointer('pointerenter');
    expect(el.hasAttribute('data-hover')).toBe(true);
    pointer('pointerleave');
    vi.advanceTimersByTime(200);
    expect(el.hasAttribute('data-hover')).toBe(true);
    // Back over the element in time: still open.
    pointer('pointerenter');
    vi.advanceTimersByTime(1000);
    expect(el.hasAttribute('data-hover')).toBe(true);
    pointer('pointerleave');
    vi.advanceTimersByTime(300);
    expect(el.hasAttribute('data-hover')).toBe(false);
    // Touch doesn't hover; a tap on the rail opens it instead.
    pointer('pointerenter', 'touch');
    expect(el.hasAttribute('data-hover')).toBe(false);
    vi.useRealTimers();
  });

  it('follows links added later', async () => {
    const el = await mount();
    const link = document.createElement('a');
    link.href = '#four';
    link.textContent = 'Four';
    el.append(link);
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); await el.updateComplete; });
    expect(el.shadowRoot!.querySelectorAll('[part="marker"]')).toHaveLength(4);
  });
});
