import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-dashboard';
import type { PfDashboard } from '../../elements/components/pf-dashboard';
import { clampItem, collides, moveItem, reflow, settle, type DashboardItem } from '../../elements/components/dashboard-layout';

afterEach(() => document.body.replaceChildren());

const at = (items: DashboardItem[]) => Object.fromEntries(items.map((i) => [i.id, [i.x, i.y, i.w, i.h]]));

describe('dashboard layout', () => {
  it('collides only when cells are shared', () => {
    expect(collides({ x: 0, y: 0, w: 2, h: 2 }, { x: 2, y: 0, w: 2, h: 2 })).toBe(false);
    expect(collides({ x: 0, y: 0, w: 2, h: 2 }, { x: 1, y: 1, w: 2, h: 2 })).toBe(true);
  });

  it('clamps to the grid, the 2 by 2 minimum and the widget’s own limits', () => {
    expect(clampItem({ id: 'a', x: 30, y: -1, w: 1, h: 1 }, 24)).toMatchObject({ x: 22, y: 0, w: 2, h: 2 });
    expect(clampItem({ id: 'a', x: 0, y: 0, w: 20, h: 9, maxW: 8, maxH: 4, minW: 3 }, 24)).toMatchObject({ w: 8, h: 4 });
    expect(clampItem({ id: 'a', x: 0, y: 0, w: 2, h: 2, minW: 6 }, 24)).toMatchObject({ w: 6 });
  });

  it('settles overlaps by moving later widgets down, and leaves gaps alone', () => {
    const out = settle([
      { id: 'a', x: 0, y: 0, w: 12, h: 4 },
      { id: 'b', x: 6, y: 2, w: 12, h: 3 },
      { id: 'c', x: 0, y: 10, w: 6, h: 2 },
    ], 24);
    expect(at(out)).toEqual({ a: [0, 0, 12, 4], b: [6, 4, 12, 3], c: [0, 10, 6, 2] });
  });

  it('moving a widget pushes the ones in its way down, in cascade', () => {
    const items = [
      { id: 'a', x: 0, y: 0, w: 12, h: 2 },
      { id: 'b', x: 12, y: 0, w: 12, h: 2 },
      { id: 'c', x: 12, y: 2, w: 12, h: 2 },
    ];
    expect(at(moveItem(items, 'a', { x: 12 }, 24))).toEqual({ a: [12, 0, 12, 2], b: [12, 2, 12, 2], c: [12, 4, 12, 2] });
    expect(at(moveItem(items, 'a', { w: 14 }, 24))).toEqual({ a: [0, 0, 14, 2], b: [12, 2, 12, 2], c: [12, 4, 12, 2] });
  });

  it('reflows in reading order onto fewer columns, or stacks on one', () => {
    const items = [
      { id: 'b', x: 12, y: 0, w: 12, h: 3 },
      { id: 'a', x: 0, y: 0, w: 12, h: 2 },
      { id: 'c', x: 0, y: 3, w: 24, h: 2 },
    ];
    expect(at(reflow(items, 24, 8))).toEqual({ a: [0, 0, 4, 2], b: [4, 0, 4, 3], c: [0, 3, 8, 2] });
    expect(at(reflow(items, 24, 1))).toEqual({ a: [0, 0, 1, 2], b: [0, 2, 1, 3], c: [0, 5, 1, 2] });
  });
});

const mount = async (markup: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector('pf-dashboard') as PfDashboard;
  await el.updateComplete;
  const cell = (id: string) => el.shadowRoot!.querySelector<HTMLElement>(`.widget[data-id="${id}"]`)!;
  return { el, cell };
};

const PAGE = `<pf-dashboard label="Network">
  <section slot="traffic" data-x="0" data-y="0" data-w="12" data-h="3"><h3>Traffic</h3></section>
  <section slot="clients" data-x="12" data-y="0" data-w="12" data-h="3" aria-label="Clients now"></section>
  <section slot="alerts" data-x="0" data-y="3" data-w="24" data-h="2"></section>
</pf-dashboard>`;

describe('pf-dashboard', () => {
  it('keeps its widgets in the server HTML', () => {
    expect(renderToString(<pf-dashboard label="N"><section slot="a" data-x="0" data-y="0" data-w="6" data-h="2">A</section></pf-dashboard>)).toBe(
      '<pf-dashboard label="N"><section slot="a" data-x="0" data-y="0" data-w="6" data-h="2">A</section></pf-dashboard>',
    );
  });

  it('places the page’s widgets on the grid, each a named group with a slot', async () => {
    const { el, cell } = await mount(PAGE);
    expect(el.items.map((i) => i.id)).toEqual(['traffic', 'clients', 'alerts']);
    expect(cell('clients').style.gridColumn).toContain('13 / span 12');
    expect(cell('alerts').style.gridRow).toContain('4 / span 2');
    expect(cell('traffic').getAttribute('aria-label')).toBe('Traffic');
    expect(cell('clients').getAttribute('aria-label')).toBe('Clients now');
    expect(cell('alerts').querySelector('slot')!.name).toBe('alerts');
    expect(el.shadowRoot!.querySelector('[part="grid"]')!.getAttribute('aria-label')).toBe('Network');
  });

  it('arrow keys move a widget and Shift resizes it; the layout is reported and announced', async () => {
    const { el, cell } = await mount(PAGE);
    const layout = vi.fn();
    const item = vi.fn();
    el.addEventListener('pf-layout-change', (e) => layout((e as CustomEvent).detail));
    el.addEventListener('pf-item-change', (e) => item((e as CustomEvent).detail.item.id));
    cell('traffic').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
    await el.updateComplete;
    // Traffic moves down a row, onto Alerts, which moves down below it.
    expect(at(el.items)).toMatchObject({ traffic: [0, 1, 12, 3], alerts: [0, 4, 24, 2] });
    expect(layout).toHaveBeenCalledTimes(1);
    expect(layout.mock.calls[0][0].item.id).toBe('traffic');
    expect(item.mock.calls.map((c) => c[0]).sort()).toEqual(['alerts', 'traffic']);
    expect(el.shadowRoot!.querySelector('.sr')!.textContent).toBe('Traffic: column 1, row 2');
    cell('traffic').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, composed: true }));
    await el.updateComplete;
    expect(at(el.items).traffic).toEqual([0, 1, 13, 3]);
    expect(el.shadowRoot!.querySelector('.sr')!.textContent).toBe('Traffic: 13 columns by 3 rows');
  });

  it('a move off the grid changes nothing and reports nothing', async () => {
    const { el, cell } = await mount(PAGE);
    const layout = vi.fn();
    el.addEventListener('pf-layout-change', layout);
    cell('traffic').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, composed: true }));
    cell('traffic').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }));
    expect(layout).not.toHaveBeenCalled();
  });

  it('the menu reports Edit and Delete with the widget', async () => {
    const { el, cell } = await mount(PAGE);
    const seen: string[] = [];
    el.addEventListener('pf-edit', (e) => seen.push(`edit:${(e as CustomEvent).detail.item.id}`));
    el.addEventListener('pf-remove', (e) => seen.push(`remove:${(e as CustomEvent).detail.item.id}`));
    const menu = cell('clients').querySelector('pf-menu')!;
    expect(menu.getAttribute('label')).toBe('Widget actions');
    menu.dispatchEvent(new CustomEvent('pf-select', { detail: { value: 'edit' } }));
    menu.dispatchEvent(new CustomEvent('pf-select', { detail: { value: 'remove' } }));
    expect(seen).toEqual(['edit:clients', 'remove:clients']);
  });

  it('readonly: no Tab stops, menu or handle, and keys do nothing', async () => {
    const { el, cell } = await mount(PAGE.replace('<pf-dashboard', '<pf-dashboard readonly'));
    expect(cell('traffic').hasAttribute('tabindex')).toBe(false);
    expect(cell('traffic').querySelector('pf-menu, .handle')).toBeNull();
    cell('traffic').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
    await el.updateComplete;
    expect(at(el.items).traffic).toEqual([0, 0, 12, 3]);
  });

  it('items from script replace the page’s; the same layout passed back changes nothing', async () => {
    const { el, cell } = await mount(PAGE);
    el.items = [{ id: 'traffic', x: 0, y: 0, w: 6, h: 2 }, { id: 'clients', x: 3, y: 0, w: 6, h: 2 }];
    await el.updateComplete;
    expect(at(el.items)).toEqual({ traffic: [0, 0, 6, 2], clients: [3, 2, 6, 2] });
    expect(cell('alerts')).toBeNull();
    const before = el.shadowRoot!.querySelector('.widget');
    el.items = el.items;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.widget')).toBe(before);
  });
});
