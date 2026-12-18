import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-chip-list';
import type { PfChipList } from '../../elements/components/pf-chip-list';

afterEach(() => document.body.replaceChildren());

const mount = async (attrs = '', options = '<option>Site: Office</option><option label="Online">online</option><option>Floor 2</option>') => {
  document.body.innerHTML = `<pf-chip-list label="Filters" ${attrs}>${options}<a href="#more">Edit filters</a></pf-chip-list>`;
  const el = document.querySelector('pf-chip-list') as PfChipList;
  await el.updateComplete;
  const root = el.shadowRoot!;
  return { el, root, texts: () => [...root.querySelectorAll('.chip .text')].map((t) => t.textContent) };
};

describe('pf-chip-list', () => {
  it('keeps its chips in the server HTML', () => {
    expect(renderToString(<pf-chip-list label="F"><option>A</option></pf-chip-list>)).toBe('<pf-chip-list label="F"><option>A</option></pf-chip-list>');
  });

  it('a chip per option, each with a named remove button, in a named list; Clear all with two or more', async () => {
    const { root, texts } = await mount();
    expect(texts()).toEqual(['Site: Office', 'Online', 'Floor 2']);
    expect(root.querySelector('ul')!.getAttribute('aria-label')).toBe('Filters');
    expect([...root.querySelectorAll('.remove')].map((b) => b.getAttribute('aria-label'))).toEqual(['Remove Site: Office', 'Remove Online', 'Remove Floor 2']);
    expect(root.querySelector('.clear')!.textContent!.trim()).toBe('Clear all');
    expect(root.querySelector('slot')).not.toBeNull();
  });

  it('removing fires pf-remove, drops the chip, moves focus to the next and announces it', async () => {
    const { el, root, texts } = await mount();
    const seen = vi.fn();
    el.addEventListener('pf-remove', (e) => seen((e as CustomEvent).detail.values));
    root.querySelectorAll<HTMLButtonElement>('.remove')[1].click();
    await el.updateComplete;
    await el.updateComplete;
    expect(seen).toHaveBeenCalledWith(['Online']);
    expect(texts()).toEqual(['Site: Office', 'Floor 2']);
    expect(root.activeElement).toBe(root.querySelectorAll('.remove')[1]);
    expect(root.querySelector('.sr')!.textContent).toBe('Removed Online');
  });

  it('a cancelled pf-remove keeps the chips; Clear all reports them all', async () => {
    const { el, root, texts } = await mount();
    el.addEventListener('pf-remove', (e) => e.preventDefault(), { once: true });
    root.querySelector<HTMLButtonElement>('.remove')!.click();
    await el.updateComplete;
    expect(texts()).toHaveLength(3);
    const seen = vi.fn();
    el.addEventListener('pf-remove', (e) => seen((e as CustomEvent).detail.values));
    root.querySelector<HTMLButtonElement>('.clear')!.click();
    await el.updateComplete;
    expect(seen).toHaveBeenCalledWith(['Site: Office', 'Online', 'Floor 2']);
    expect(texts()).toEqual([]);
    expect(root.querySelector('.clear')).toBeNull();
  });

  it('readonly and disabled have no buttons; no-clear-all and one chip have no Clear all', async () => {
    for (const attr of ['readonly', 'disabled']) {
      const { root } = await mount(attr);
      expect(root.querySelector('.remove, .clear')).toBeNull();
    }
    expect((await mount('no-clear-all')).root.querySelector('.clear')).toBeNull();
    expect((await mount('', '<option>Only</option>')).root.querySelector('.clear')).toBeNull();
  });

  it('chips from script replace the page’s; custom labels', async () => {
    const { el, root, texts } = await mount('remove-label="Drop" clear-label="Reset"');
    el.chips = ['x', 'y'];
    await el.updateComplete;
    expect(texts()).toEqual(['x', 'y']);
    expect(root.querySelector('.remove')!.getAttribute('aria-label')).toBe('Drop x');
    expect(root.querySelector('.clear')!.textContent!.trim()).toBe('Reset');
  });
});
