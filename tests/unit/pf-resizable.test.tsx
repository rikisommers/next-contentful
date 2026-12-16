import React from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-resizable';
import type { PfResizable, PfResizablePanel } from '../../elements/components/pf-resizable';

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
  vi.restoreAllMocks();
});

// happy-dom does no layout: give the group a width so drags have something to be a share of.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const width = this.localName === 'pf-resizable' ? 1000 : 0;
    return { width, height: width, top: 0, left: 0, right: width, bottom: width, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  });
});

const group = () => document.querySelector('pf-resizable') as PfResizable;
const panel = (id: string) => document.getElementById(id) as PfResizablePanel;
const handle = () => document.querySelector<HTMLElement>('pf-resizable-handle')!;
const settle = () =>
  act(async () => {
    await Promise.all([...document.querySelectorAll<PfResizable | PfResizablePanel>('pf-resizable, pf-resizable-panel, pf-resizable-handle')].map((el) => el.updateComplete));
    await Promise.resolve();
  });
const flex = (id: string) => document.getElementById(id)!.style.flex;

/** Listens to the group's events (React passes no event props to custom elements here). */
function listen() {
  const onResize = vi.fn();
  const onCollapse = vi.fn();
  group().addEventListener('pf-resize', (e) => onResize((e as CustomEvent).detail.panels));
  group().addEventListener('pf-collapse', (e) => onCollapse((e as CustomEvent).detail.id, (e as CustomEvent).detail.collapsed));
  return { onResize, onCollapse };
}

function Demo({ direction, third }: { direction?: 'horizontal' | 'vertical'; third?: boolean }) {
  return (
    <pf-resizable storage-key="test-split" direction={direction}>
      <pf-resizable-panel id="files" default-size={30} min-size={20} max-size={60} collapsible>Files</pf-resizable-panel>
      <pf-resizable-handle label="Resize files" grip />
      <pf-resizable-panel id="code" default-size={70} min-size={30}>Code</pf-resizable-panel>
      {third && <pf-resizable-handle label="Resize preview" />}
      {third && <pf-resizable-panel id="preview">Preview</pf-resizable-panel>}
    </pf-resizable>
  );
}

describe('pf-resizable markup (made by the elements)', () => {
  it('panels take their default share and handles label themselves, with a grip', async () => {
    render(<Demo />);
    await settle();
    expect(flex('files')).toBe('0 1 30%');
    expect(panel('files')).toHaveAttribute('role', 'group');
    expect(handle()).toHaveAttribute('role', 'separator');
    expect(handle()).toHaveAttribute('tabindex', '0');
    expect(handle()).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle()).toHaveAccessibleName('Resize files');
    expect(handle().querySelector('.pf-resizable__grip')).not.toBeNull();
    expect(document.querySelectorAll('pf-resizable-handle')[0].querySelectorAll('.pf-resizable__grip')).toHaveLength(1);
  });

  it('a stacked group has horizontal separators', async () => {
    render(<Demo direction="vertical" />);
    await settle();
    expect(handle()).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('a panel given an id-less, attribute-only markup still works (plain HTML)', async () => {
    document.body.innerHTML = '<pf-resizable><pf-resizable-panel default-size="40">A</pf-resizable-panel><pf-resizable-handle label="Resize"></pf-resizable-handle><pf-resizable-panel>B</pf-resizable-panel></pf-resizable>';
    await settle();
    const [a] = document.querySelectorAll<PfResizablePanel>('pf-resizable-panel');
    expect(a.id).toMatch(/^pf-resizable-panel-/);
    expect(a.style.flex).toBe('0 1 40%');
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    expect(a.style.flex).toBe('0 1 45%');
  });
});

describe('pf-resizable', () => {
  it('keys resize the pair within bounds, and the h reports the previous panel’s size', async () => {
    render(<Demo />);
    await settle();
    const { onResize } = listen();
    const h = handle();
    expect(h).toHaveAttribute('aria-controls', 'files code');
    expect(h).toHaveAttribute('aria-valuenow', '30');

    fireEvent.keyDown(h, { key: 'ArrowRight' });
    expect(flex('files')).toBe('0 1 35%');
    expect(flex('code')).toBe('0 1 65%');
    fireEvent.keyDown(h, { key: 'ArrowLeft', shiftKey: true });
    expect(flex('files')).toBe('0 1 34%');
    fireEvent.keyDown(h, { key: 'End' });
    expect(flex('files')).toBe('0 1 60%');
    expect(h).toHaveAttribute('aria-valuenow', '60');
    expect(onResize).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: 'files', size: 60 }),
      expect.objectContaining({ id: 'code', size: 40 }),
    ]);
    expect(JSON.parse(localStorage.getItem('test-split')!)).toEqual({ files: 60, code: 40 });
  });

  it('Enter collapses and expands the collapsible panel, giving its space to the other', async () => {
    render(<Demo />);
    await settle();
    const { onCollapse } = listen();
    const panelEvents = vi.fn();
    panel('files').addEventListener('pf-collapse', (e) => panelEvents((e as CustomEvent).detail.collapsed));
    const h = handle();
    fireEvent.keyDown(h, { key: 'Enter' });
    expect(document.getElementById('files')).toHaveAttribute('data-collapsed');
    expect(flex('files')).toBe('0 1 0%');
    expect(flex('code')).toBe('0 1 100%');
    expect(onCollapse).toHaveBeenLastCalledWith('files', true);
    fireEvent.keyDown(h, { key: 'Enter' });
    expect(document.getElementById('files')).not.toHaveAttribute('data-collapsed');
    expect(flex('files')).toBe('0 1 30%');
    expect(onCollapse).toHaveBeenLastCalledWith('files', false);
    expect(panelEvents.mock.calls).toEqual([[true], [false]]);
  });

  it('drags with the pointer, and a double click resets both panels', async () => {
    render(<Demo />);
    await settle();
    const h = handle();
    fireEvent.pointerDown(h, { button: 0, clientX: 300, pointerId: 1 });
    expect(h).toHaveAttribute('data-dragging');
    expect(document.documentElement).toHaveAttribute('data-pf-resizing', 'x');
    fireEvent.pointerMove(document, { clientX: 400, pointerId: 1 }); // +100px of 1000
    expect(flex('files')).toBe('0 1 40%');
    fireEvent.pointerUp(document, { pointerId: 1 });
    expect(h).not.toHaveAttribute('data-dragging');
    expect(document.documentElement).not.toHaveAttribute('data-pf-resizing');
    expect(JSON.parse(localStorage.getItem('test-split')!).files).toBe(40);

    fireEvent.doubleClick(h);
    expect(flex('files')).toBe('0 1 30%');
  });

  it('restores remembered sizes, and picks up a panel added later', async () => {
    localStorage.setItem('test-split', JSON.stringify({ files: 45, code: 55 }));
    const { rerender } = render(<Demo />);
    await settle();
    expect(flex('files')).toBe('0 1 45%');

    rerender(<Demo third />);
    await settle();
    const [, second] = document.querySelectorAll<HTMLElement>('pf-resizable-handle');
    expect(second).toHaveAttribute('aria-controls', 'code preview');
    expect(group().sizes.map((p) => p.id)).toEqual(['files', 'code', 'preview']);
  });

  it('a panel collapses and expands itself, and reports its size', async () => {
    render(<Demo />);
    await settle();
    panel('files').collapse();
    expect(panel('files').collapsed).toBe(true);
    panel('files').expand();
    expect(panel('files').size).toBe(30);
  });

  it('changing a panel attribute later takes effect and keeps its size', async () => {
    const { rerender } = render(<Demo />);
    await settle();
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    expect(flex('files')).toBe('0 1 35%');
    panel('files').maxSize = 32;
    await settle();
    expect(handle()).toHaveAttribute('aria-valuemax', '32');
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    expect(Number(handle().getAttribute('aria-valuenow'))).toBeLessThanOrEqual(35);
    rerender(<Demo />);
  });

  it('collapse() and expand() by id', async () => {
    render(<Demo />);
    await settle();
    group().collapse('files');
    expect(group().sizes[0]).toMatchObject({ id: 'files', collapsed: true });
    group().expand('files');
    expect(group().sizes[0]).toMatchObject({ id: 'files', collapsed: false, size: 30 });
  });
});
