import React from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-sidebar';
import '../../elements/components/pf-sidebar-menu';
import type { PfSidebar, PfSidebarTrigger } from '../../elements/components/pf-sidebar';
import type { PfSidebarItem, PfSidebarSubmenu } from '../../elements/components/pf-sidebar-menu';

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

const TAGS = 'pf-sidebar, pf-sidebar-trigger, pf-sidebar-menu, pf-sidebar-item, pf-sidebar-submenu';
const settle = () =>
  act(async () => {
    for (let i = 0; i < 3; i++) {
      await Promise.all([...document.querySelectorAll<PfSidebar>(TAGS)].map((el) => el.updateComplete));
      await new Promise((r) => setTimeout(r, 0));
    }
  });

const sidebar = (id = 'nav') => document.getElementById(id) as PfSidebar;
const shadow = (el: Element) => el.shadowRoot!;
const panel = (id = 'nav') => shadow(sidebar(id)).querySelector<HTMLElement>('nav')!;
const headerToggle = (id = 'nav') => shadow(sidebar(id)).querySelector<HTMLButtonElement>('.trigger')!;
const handle = (id = 'nav') => shadow(sidebar(id)).querySelector<HTMLElement>('.resize');
// React sets the elements' properties, so find them by property rather than attribute.
const item = (label: string) => [...document.querySelectorAll<PfSidebarItem>('pf-sidebar-item')].find((el) => el.label === label)!;
const submenu = (label: string) => [...document.querySelectorAll<PfSidebarSubmenu>('pf-sidebar-submenu')].find((el) => el.label === label)!;
const link = (label: string) => shadow(item(label)).querySelector<HTMLElement>('.item')!;

type Attrs = Record<string, string | number | boolean | undefined | React.CSSProperties>;

function Demo({ extra, ...attrs }: Attrs & { extra?: boolean }) {
  return (
    <>
      <pf-sidebar id="nav" heading="Workspace" open {...attrs}>
        <pf-sidebar-menu label="Main">
          <pf-sidebar-item href="/" label="Home" active>
            <svg slot="icon" />
          </pf-sidebar-item>
          <pf-sidebar-item href="/inbox" label="Inbox" badge={3} />
          <pf-sidebar-submenu label="Projects" open>
            <pf-sidebar-item href="/a" label="Alpha" />
          </pf-sidebar-submenu>
          <pf-sidebar-submenu label="Archive">
            <pf-sidebar-item href="/b" label="Beta" />
          </pf-sidebar-submenu>
          {extra && <pf-sidebar-item href="/c" label="Gamma" />}
        </pf-sidebar-menu>
        <p slot="page-content">Page</p>
      </pf-sidebar>
      <pf-sidebar-trigger target="nav" label="Menu" />
      <button type="button" data-sidebar="nav">Remote</button>
    </>
  );
}

describe('pf-sidebar markup (made by the elements)', () => {
  it('renders the nav landmark, heading, toggle and the slotted content', async () => {
    render(<Demo />);
    await settle();
    const nav = panel();
    expect(nav).toHaveAttribute('aria-label', 'Sidebar');
    expect(shadow(sidebar()).querySelector('.title')).toHaveTextContent('Workspace');
    expect(headerToggle()).toHaveAttribute('aria-label', 'Workspace');
    expect(headerToggle()).toHaveAttribute('aria-expanded', 'true');
    const pageSlot = shadow(sidebar()).querySelector<HTMLSlotElement>('slot[name="page-content"]')!;
    expect(pageSlot.assignedElements()[0]).toHaveTextContent('Page');
  });

  it('is closed without `open`, and side and size reflect', async () => {
    render(<Demo open={undefined} side="right" size="sm" collapsible="offcanvas" />);
    await settle();
    expect(sidebar().open).toBe(false);
    expect(sidebar()).toHaveAttribute('side', 'right');
    expect(sidebar()).toHaveAttribute('size', 'sm');
  });

  it('items are links or buttons with the current page, badge and rail letter', async () => {
    render(<Demo />);
    await settle();
    expect(item('Home')).toHaveAttribute('role', 'listitem');
    expect(link('Home').localName).toBe('a');
    expect(link('Home')).toHaveAttribute('aria-current', 'page');
    expect(link('Home')).not.toHaveAttribute('data-initial');
    expect(link('Inbox')).toHaveAttribute('data-initial', 'I');
    expect(shadow(item('Inbox')).querySelector('.badge')).toHaveTextContent('3');
  });

  it('labels menu groups and renders submenus as details', async () => {
    render(<Demo />);
    await settle();
    const menu = document.querySelector('pf-sidebar-menu')!;
    expect(shadow(menu).querySelector('[role="list"]')).toHaveAttribute('aria-labelledby', 'label');
    expect(shadow(menu).querySelector('#label')).toHaveTextContent('Main');
    expect(shadow(submenu('Projects')).querySelector('details')).toHaveProperty('open', true);
    expect(shadow(submenu('Archive')).querySelector('details')).toHaveProperty('open', false);
  });

  it('React can re-render its children: they are never moved', async () => {
    const { rerender } = render(<Demo />);
    await settle();
    rerender(<Demo extra />);
    await settle();
    expect(item('Gamma').parentElement).toBe(document.querySelector('pf-sidebar-menu'));
    rerender(<Demo />);
    await settle();
    expect(item('Gamma')).toBeUndefined();
  });
});

describe('pf-sidebar behaviour', () => {
  it('toggles from its own toggle, a pf-sidebar-trigger and a data-sidebar element, keeping them in step', async () => {
    render(<Demo />);
    await settle();
    const onToggle = vi.fn();
    sidebar().addEventListener('pf-toggle', (e) => e.target === sidebar() && onToggle((e as CustomEvent).detail.open));
    const trigger = document.querySelector<PfSidebarTrigger>('pf-sidebar-trigger')!;
    const remote = document.querySelector<HTMLButtonElement>('[data-sidebar="nav"]')!;
    expect(trigger.expanded).toBe(true);
    expect(remote).toHaveAttribute('aria-controls', 'nav');

    fireEvent.click(headerToggle());
    await settle();
    expect(sidebar().open).toBe(false);
    expect(trigger.expanded).toBe(false);
    expect(remote).toHaveAttribute('aria-expanded', 'false');
    expect(onToggle).toHaveBeenLastCalledWith(false);

    fireEvent.click(shadow(trigger).querySelector('button')!);
    await settle();
    expect(sidebar().open).toBe(true);
    expect(headerToggle()).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(remote);
    await settle();
    expect(sidebar().open).toBe(false);
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it('collapsed to the rail, top-level rows show the rail and nested ones do not', async () => {
    render(<Demo />);
    await settle();
    sidebar().close();
    await settle();
    expect(item('Home')).toHaveAttribute('rail');
    expect(submenu('Projects')).toHaveAttribute('rail');
    expect(document.querySelector('pf-sidebar-menu')).toHaveAttribute('rail');
    expect(item('Alpha')).not.toHaveAttribute('rail');
    sidebar().show();
    await settle();
    expect(item('Home')).not.toHaveAttribute('rail');
  });

  it('closes submenus when it collapses and reopens the same ones when it expands', async () => {
    render(<Demo />);
    await settle();
    sidebar().close();
    await settle();
    expect([submenu('Projects').open, submenu('Archive').open]).toEqual([false, false]);
    sidebar().show();
    await settle();
    expect([submenu('Projects').open, submenu('Archive').open]).toEqual([true, false]);
  });

  it('opening an off-canvas sidebar moves focus into it, and closing returns it to the trigger', async () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    render(
      <>
        <pf-sidebar id="editor" side="right" collapsible="offcanvas">
          <div slot="sidebar-content">
            <button type="button" hidden>Hidden</button>
            <button type="button">Field</button>
          </div>
          <p slot="page-content">Page</p>
        </pf-sidebar>
        <pf-sidebar-trigger target="editor" label="Editor" />
      </>,
    );
    await settle();
    const trigger = document.querySelector<PfSidebarTrigger>('pf-sidebar-trigger')!;
    fireEvent.click(shadow(trigger).querySelector('button')!);
    await settle();
    expect(document.activeElement).toHaveTextContent('Field');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(sidebar('editor').open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    vi.restoreAllMocks();
  });

  it('makes a collapsed off-canvas panel inert', async () => {
    render(<Demo collapsible="offcanvas" />);
    await settle();
    expect(panel().inert).toBe(false);
    sidebar().close();
    await settle();
    expect(panel().inert).toBe(true);
  });

  it('over the page with a backdrop: the page goes inert; Esc and the backdrop close it', async () => {
    render(<Demo mode="over" backdrop collapsible="offcanvas" />);
    await settle();
    const el = sidebar();
    expect(el.inset!.inert).toBe(true);
    expect(el).toHaveAttribute('data-modal');

    fireEvent.keyDown(document, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(false);
    expect(el.inset!.inert).toBe(false);

    el.show();
    await settle();
    fireEvent.click(shadow(el).querySelector('.backdrop')!);
    await settle();
    expect(el.open).toBe(false);
  });

  it('closes when a link is chosen while it lies over the page, but not when it pushes the page', async () => {
    const { unmount } = render(<Demo />);
    await settle();
    fireEvent.click(link('Alpha'));
    await settle();
    expect(sidebar().open).toBe(true);
    unmount();

    render(<Demo mode="over" />);
    await settle();
    fireEvent.click(link('Alpha'));
    await settle();
    expect(sidebar().open).toBe(false);
  });

  it("a nested sidebar's toggle does not toggle the outer one", async () => {
    render(
      <pf-sidebar id="outer" open>
        <p>Outer</p>
        <pf-sidebar id="inner" slot="page-content" side="right" open>
          <p>Inner</p>
          <pf-sidebar-trigger />
          <p slot="page-content">Page</p>
        </pf-sidebar>
      </pf-sidebar>,
    );
    await settle();
    fireEvent.click(headerToggle('inner'));
    await settle();
    expect(sidebar('inner').open).toBe(false);
    expect(sidebar('outer').open).toBe(true);
    fireEvent.click(shadow(document.querySelector('pf-sidebar-trigger')!).querySelector('button')!);
    await settle();
    expect(sidebar('inner').open).toBe(true);
    expect(sidebar('outer').open).toBe(true);
  });

  it('a nested sidebar opened over the page with a backdrop makes the outer panel inert too', async () => {
    render(
      <pf-sidebar id="outer" open>
        <p>Outer</p>
        <pf-sidebar id="inner" slot="page-content" side="right" mode="over" backdrop collapsible="offcanvas">
          <p>Inner</p>
          <p slot="page-content">Page</p>
        </pf-sidebar>
      </pf-sidebar>,
    );
    await settle();
    expect(panel('outer').inert).toBe(false);
    sidebar('inner').show();
    await settle();
    expect(panel('outer').inert).toBe(true);
    sidebar('inner').close();
    await settle();
    expect(panel('outer').inert).toBe(false);
  });

  it('size="auto" reflects', async () => {
    render(<pf-sidebar id="nav" open size="auto"><p>Content</p></pf-sidebar>);
    await settle();
    expect(sidebar().getAttribute('size')).toBe('auto');
  });
});

describe('pf-sidebar items and submenus, more', () => {
  it("an item's actions sit beside its link, shown only when given and not on the rail", async () => {
    render(
      <pf-sidebar id="nav" open collapsible="icon">
        <pf-sidebar-menu>
          <pf-sidebar-item href="#a" label="A"><button slot="actions" aria-label="A options">…</button></pf-sidebar-item>
          <pf-sidebar-item href="#b" label="B" />
        </pf-sidebar-menu>
      </pf-sidebar>,
    );
    await settle();
    const actions = (label: string) => shadow(item(label)).querySelector<HTMLElement>('[part="actions"]')!;
    expect(actions('A').hidden).toBe(false);
    expect(actions('B').hidden).toBe(true);
    expect(link('A').querySelector('slot[name="actions"]')).toBeNull();
    sidebar().close();
    await settle();
    expect(item('A').hasAttribute('rail')).toBe(true);
  });

  it('on the rail a mouse opens a submenu by hovering and leaving closes it; touch does not', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(
        <pf-sidebar id="nav" collapsible="icon">
          <pf-sidebar-menu>
            <pf-sidebar-submenu label="Reports"><pf-sidebar-item href="#d" label="Daily" /></pf-sidebar-submenu>
          </pf-sidebar-menu>
        </pf-sidebar>,
      );
      await act(async () => { await vi.advanceTimersByTimeAsync(10); });
      const reports = submenu('Reports');
      expect(reports.hasAttribute('rail')).toBe(true);
      reports.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
      expect(reports.open).toBe(false);
      reports.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      expect(reports.open).toBe(true);
      reports.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      await act(async () => { await vi.advanceTimersByTimeAsync(400); });
      expect(reports.open).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('pf-sidebar and the page', () => {
  it('publishes the room it takes, for fixed elements in the page', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.style.width === 'var(--_open)' ? 256 : this.style.width === 'var(--pf-sidebar-rail)' ? 56 : 0;
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
    render(<Demo />);
    await settle();
    expect(sidebar().style.getPropertyValue('--pf-sidebar-left')).toBe('256px');
    sidebar().close();
    await settle();
    expect(sidebar().style.getPropertyValue('--pf-sidebar-left')).toBe('56px');
    vi.restoreAllMocks();
  });

  it('closes an off-canvas panel on Esc when the focus is in it, but leaves Esc to a dialog inside', async () => {
    render(
      <pf-sidebar id="editor" side="right" collapsible="offcanvas" open>
        <div slot="sidebar-content">
          <button type="button">Field</button>
          <dialog open>
            <button type="button">In dialog</button>
          </dialog>
        </div>
        <p slot="page-content">Page</p>
      </pf-sidebar>,
    );
    await settle();
    const el = sidebar('editor');
    document.querySelector<HTMLButtonElement>('dialog button')!.focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(true);

    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(true); // the focus is not in it

    document.querySelector<HTMLButtonElement>('[slot="sidebar-content"] > button')!.focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(false);
  });
});

describe('pf-sidebar resizing', () => {
  // happy-dom does no layout: an element is as wide as its inline px width (the bounds probe sets one).
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = parseFloat(this.style.width) || 0;
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const width = () => panel().style.getPropertyValue('--pf-sidebar-width');

  it('renders a separator only when resizable, and arrow keys, Home and End resize within bounds', async () => {
    render(<Demo resizable min-width="200px" max-width="400px" storage-key="test-width" />);
    await settle();
    const onResize = vi.fn();
    sidebar().addEventListener('pf-resize', (e) => onResize((e as CustomEvent).detail.width));
    const h = handle()!;
    expect(h).toHaveAttribute('role', 'separator');
    expect(h).toHaveAttribute('aria-label', 'Resize Sidebar');

    fireEvent.keyDown(h, { key: 'End' });
    expect(width()).toBe('400px');
    expect(onResize).toHaveBeenLastCalledWith(400);
    fireEvent.keyDown(h, { key: 'ArrowLeft' });
    expect(width()).toBe('384px');
    fireEvent.keyDown(h, { key: 'ArrowLeft', shiftKey: true });
    expect(width()).toBe('380px');
    fireEvent.keyDown(h, { key: 'Home' });
    expect(width()).toBe('200px');
    expect(localStorage.getItem('test-width')).toBe('200');
    expect(h).toHaveAttribute('aria-valuenow', '200');
  });

  it('restores the remembered width, and drops the handle while collapsed', async () => {
    localStorage.setItem('test-width', '300');
    render(<Demo resizable min-width="200px" max-width="400px" storage-key="test-width" />);
    await settle();
    expect(width()).toBe('300px');
    sidebar().close();
    await settle();
    expect(handle()).toBeNull();
  });

  it('max-width="none" stops only at the space the sidebar is in', async () => {
    render(<Demo resizable min-width="200px" max-width="none" style={{ width: '700px' }} />);
    await settle();
    fireEvent.keyDown(handle()!, { key: 'End' });
    expect(width()).toBe('700px');
  });

  it('new bounds clamp the width without forgetting the chosen one, and turning resizing off drops it', async () => {
    const { rerender } = render(<Demo resizable min-width="200px" max-width="400px" storage-key="test-width" />);
    await settle();
    fireEvent.keyDown(handle()!, { key: 'End' });
    expect(width()).toBe('400px');

    rerender(<Demo resizable min-width="200px" max-width="300px" storage-key="test-width" />);
    await settle();
    expect(width()).toBe('300px');
    expect(localStorage.getItem('test-width')).toBe('400');
    rerender(<Demo resizable min-width="200px" max-width="500px" storage-key="test-width" />);
    await settle();
    expect(width()).toBe('400px');

    rerender(<Demo min-width="200px" max-width="500px" storage-key="test-width" />);
    await settle();
    expect(width()).toBe('');
    expect(handle()).toBeNull();
  });

  it('warns when two resizable sidebars share a storage key', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <pf-sidebar id="one" resizable storage-key="shared" />
        <pf-sidebar id="two" resizable storage-key="shared" />
      </>,
    );
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"shared"');
  });
});
