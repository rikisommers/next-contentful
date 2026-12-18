import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import '../../elements/components/pf-tooltip';
import type { PfTooltip } from '../../elements/components/pf-tooltip';
import { placeBeside } from '../../elements/components/place';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const settle = (el: PfTooltip) => act(async () => { await el.updateComplete; });

const mount = async (markup: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector('pf-tooltip') as PfTooltip;
  await settle(el);
  return el;
};

const pointer = (target: Element, type: string, relatedTarget: EventTarget | null = null) => {
  const event = new MouseEvent(type, { bubbles: true, composed: true, relatedTarget });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  target.dispatchEvent(event);
};

describe('pf-tooltip', () => {
  it('keeps the trigger and content in the server HTML', () => {
    expect(renderToString(<pf-tooltip position="bottom"><button slot="trigger">?</button><span>Help</span></pf-tooltip>)).toBe(
      '<pf-tooltip position="bottom"><button slot="trigger">?</button><span>Help</span></pf-tooltip>',
    );
  });

  it('opens on hover, describes the trigger, and closes after leaving', async () => {
    vi.useFakeTimers();
    const el = await mount('<pf-tooltip><button slot="trigger" aria-describedby="other">?</button><span>Help</span></pf-tooltip>');
    const trigger = el.querySelector('button')!;
    const onToggle = vi.fn();
    el.addEventListener('pf-toggle', onToggle);
    pointer(trigger, 'pointerover');
    expect(el.open).toBe(true);
    const content = el.querySelector('span')!;
    expect(content.id).toMatch(/^pf-tooltip-/);
    expect(trigger.getAttribute('aria-describedby')).toBe(`other ${content.id}`);
    pointer(trigger, 'pointerout', document.body);
    expect(el.open).toBe(true);
    vi.advanceTimersByTime(150);
    expect(el.open).toBe(false);
    expect(onToggle.mock.calls.map((c) => c[0].detail)).toEqual([{ open: true }, { open: false }]);
  });

  it('stays open while the pointer moves within it', async () => {
    vi.useFakeTimers();
    const el = await mount('<pf-tooltip><button slot="trigger">?</button><span>Help</span></pf-tooltip>');
    const trigger = el.querySelector('button')!;
    pointer(trigger, 'pointerover');
    pointer(trigger, 'pointerout', el.shadowRoot!.querySelector('.tip'));
    vi.advanceTimersByTime(500);
    expect(el.open).toBe(true);
  });

  it('waits for the delay before opening', async () => {
    vi.useFakeTimers();
    const el = await mount('<pf-tooltip delay="300"><button slot="trigger">?</button><span>Help</span></pf-tooltip>');
    pointer(el.querySelector('button')!, 'pointerover');
    expect(el.open).toBe(false);
    vi.advanceTimersByTime(300);
    expect(el.open).toBe(true);
  });

  it('closes on Escape before anything else hears it, and on press', async () => {
    const el = await mount('<pf-tooltip><button slot="trigger">?</button><span>Help</span></pf-tooltip>');
    el.show();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(el.open).toBe(false);
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
    el.show();
    pointer(el.querySelector('button')!, 'pointerdown');
    expect(el.open).toBe(false);
  });

  it('never opens when disabled', async () => {
    const el = await mount('<pf-tooltip disabled><button slot="trigger">?</button><span>Help</span></pf-tooltip>');
    pointer(el.querySelector('button')!, 'pointerover');
    expect(el.open).toBe(false);
  });

  it('describes with bare text through aria-description, and takes it off when removed', async () => {
    const el = await mount('<pf-tooltip><button slot="trigger">?</button>Plain help</pf-tooltip>');
    const trigger = el.querySelector('button')!;
    el.show();
    expect(trigger.getAttribute('aria-description')).toBe('Plain help');
    trigger.remove();
    document.body.append(trigger);
    el.remove();
    expect(trigger.hasAttribute('aria-description')).toBe(false);
  });
});

describe('pf-tooltip, more', () => {
  it('persist-on-click stays open when its trigger is pressed, and opens as a manual popover', async () => {
    const el = await mount('<pf-tooltip persist-on-click><button slot="trigger">Copy</button><span>Copy the link</span></pf-tooltip>');
    expect(el.shadowRoot!.querySelector('[popover]')!.getAttribute('popover')).toBe('manual');
    el.show();
    pointer(el.querySelector('button')!, 'pointerdown');
    expect(el.open).toBe(true);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(el.open).toBe(false);
  });

  it('offset sets the gap', async () => {
    const el = await mount('<pf-tooltip offset="16"><button slot="trigger">?</button><span>Help</span></pf-tooltip>');
    expect(el.shadowRoot!.querySelector<HTMLElement>('.tip')!.style.getPropertyValue('--_offset')).toBe('16px');
  });

  it('data-tooltip elements anywhere are described by it and open it on hover', async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <button data-tooltip="tip" id="one">One</button><button data-tooltip="tip" id="two">Two</button>
      <pf-tooltip id="tip"><span>Shared help</span></pf-tooltip>`;
    const el = document.querySelector('pf-tooltip') as PfTooltip;
    await settle(el);
    const content = el.querySelector('span')!;
    for (const id of ['one', 'two']) expect(document.getElementById(id)!.getAttribute('aria-describedby')).toBe(content.id);
    pointer(document.getElementById('two')!, 'pointerover');
    expect(el.open).toBe(true);
    pointer(document.getElementById('two')!, 'pointerout', document.body);
    vi.advanceTimersByTime(150);
    expect(el.open).toBe(false);
    pointer(document.getElementById('one')!, 'pointerover');
    expect(el.open).toBe(true);
    pointer(document.getElementById('one')!, 'pointerdown');
    expect(el.open).toBe(false);
    el.remove();
    expect(document.getElementById('one')!.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('placeBeside', () => {
  const trigger = { left: 100, top: 100, right: 140, bottom: 120, width: 40, height: 20 };
  const viewport = { width: 1000, height: 800 };
  const panel = { width: 60, height: 30 };

  it('centres above by default and aligns along the side', () => {
    expect(placeBeside(trigger, panel, 'top', 'center', 8, viewport)).toEqual({ x: 90, y: 62 });
    expect(placeBeside(trigger, panel, 'top', 'start', 8, viewport)).toEqual({ x: 100, y: 62 });
    expect(placeBeside(trigger, panel, 'top', 'end', 8, viewport)).toEqual({ x: 80, y: 62 });
    expect(placeBeside(trigger, panel, 'right', 'start', 8, viewport)).toEqual({ x: 148, y: 100 });
  });

  it('flips when there is no room and stays inside the viewport', () => {
    const top = { ...trigger, top: 10, bottom: 30 };
    expect(placeBeside(top, panel, 'top', 'center', 8, viewport).y).toBe(38);
    const edge = { ...trigger, left: 0, right: 40 };
    expect(placeBeside(edge, panel, 'bottom', 'center', 8, viewport).x).toBe(8);
  });
});
