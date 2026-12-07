import React from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-sidebar';
import type { PfSidebar } from '../../elements/components/pf-sidebar';
import Sidebar from '../../components/base/sidebar/sidebar';
import SidebarTrigger from '../../components/base/sidebar/sidebar-trigger';
import { SidebarItem, SidebarMenu, SidebarSubmenu } from '../../components/base/sidebar/sidebar-menu';

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

const settle = () =>
  act(async () => {
    await Promise.all([...document.querySelectorAll('pf-sidebar')].map((el) => (el as PfSidebar).updateComplete));
  });

const sidebar = (id = 'nav') => document.getElementById(id) as PfSidebar;

function Demo(props: Partial<React.ComponentProps<typeof Sidebar>>) {
  return (
    <>
      <Sidebar
        id="nav"
        title="Workspace"
        nav={
          <SidebarMenu label="Main">
            <SidebarItem href="/" label="Home" icon={<svg />} active />
            <SidebarItem href="/inbox" label="Inbox" badge={3} />
            <SidebarSubmenu label="Projects" defaultOpen>
              <SidebarItem href="/a" label="Alpha" />
            </SidebarSubmenu>
            <SidebarSubmenu label="Archive">
              <SidebarItem href="/b" label="Beta" />
            </SidebarSubmenu>
          </SidebarMenu>
        }
        {...props}
      >
        <p>Page</p>
      </Sidebar>
      <SidebarTrigger target="nav" label="Menu" />
    </>
  );
}

describe('Sidebar markup (server-rendered)', () => {
  it('renders the nav landmark, header, menu and inset, open by default', async () => {
    render(<Demo />);
    await settle();
    const el = sidebar();
    expect(el).toHaveAttribute('open');
    expect(el).toHaveAttribute('collapsible', 'icon');
    const nav = el.querySelector(':scope > nav.pf-sidebar')!;
    expect(nav).toHaveAttribute('aria-label', 'Sidebar');
    expect(nav.querySelector('.pf-sidebar__title')).toHaveTextContent('Workspace');
    expect(el.querySelector(':scope > .pf-sidebar__inset')).toHaveTextContent('Page');
  });

  it('marks the current page and gives items their rail letter and badge', () => {
    render(<Demo />);
    const home = document.querySelector('a[href="/"]')!;
    expect(home).toHaveAttribute('aria-current', 'page');
    const inbox = document.querySelector('a[href="/inbox"]')!;
    expect(inbox).toHaveAttribute('data-initial', 'I');
    expect(inbox.querySelector('.pf-sidebar__badge')).toHaveTextContent('3');
    expect(inbox).toHaveAccessibleName('Inbox 3');
  });

  it('labels menu groups and renders submenus as details', () => {
    render(<Demo />);
    const list = document.querySelector('ul.pf-sidebar__menu')!;
    expect(list).toHaveAccessibleName('Main');
    const [projects, archive] = document.querySelectorAll('details.pf-sidebar__submenu');
    expect(projects).toHaveProperty('open', true);
    expect(archive).toHaveProperty('open', false);
  });

  it('starts collapsed with defaultOpen false, and sizes and sides come through', async () => {
    render(<Demo defaultOpen={false} side="right" size="sm" collapsible="offcanvas" />);
    await settle();
    const el = sidebar();
    expect(el).not.toHaveAttribute('open');
    expect(el).toHaveAttribute('side', 'right');
    expect(el.querySelector('nav')).toHaveClass('pf-sidebar--sm');
  });
});

describe('pf-sidebar behaviour', () => {
  it('toggles from its own trigger and from a data-sidebar trigger elsewhere, keeping aria-expanded in step', async () => {
    const onToggle = vi.fn();
    render(<Demo onToggle={onToggle} />);
    await settle();
    const own = sidebar().querySelector<HTMLButtonElement>('[data-sidebar-toggle]')!;
    const remote = document.querySelector<HTMLButtonElement>('[data-sidebar="nav"]')!;
    expect(own).toHaveAttribute('aria-expanded', 'true');
    expect(remote).toHaveAttribute('aria-controls', 'nav-panel');

    fireEvent.click(own);
    await settle();
    expect(sidebar().open).toBe(false);
    expect(remote).toHaveAttribute('aria-expanded', 'false');
    expect(onToggle).toHaveBeenLastCalledWith(false);

    fireEvent.click(remote);
    await settle();
    expect(sidebar().open).toBe(true);
    expect(own).toHaveAttribute('aria-expanded', 'true');
    expect(onToggle).toHaveBeenLastCalledWith(true);
  });

  it('closes submenus when it collapses and reopens the same ones when it expands', async () => {
    render(<Demo />);
    await settle();
    const [projects, archive] = document.querySelectorAll<HTMLDetailsElement>('details.pf-sidebar__submenu');
    sidebar().close();
    await settle();
    expect([projects.open, archive.open]).toEqual([false, false]);
    sidebar().show();
    await settle();
    expect([projects.open, archive.open]).toEqual([true, false]);
  });

  it('makes a collapsed off-canvas panel inert', async () => {
    render(<Demo collapsible="offcanvas" />);
    await settle();
    const nav = sidebar().querySelector('nav')!;
    expect(nav.inert).toBe(false);
    sidebar().close();
    await settle();
    expect(nav.inert).toBe(true);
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
    fireEvent.click(el.querySelector('.pf-sidebar__backdrop')!);
    await settle();
    expect(el.open).toBe(false);
  });

  it('closes when a link is chosen while it lies over the page, but not when it pushes the page', async () => {
    const { unmount } = render(<Demo />);
    await settle();
    fireEvent.click(document.querySelector('a[href="/a"]')!);
    await settle();
    expect(sidebar().open).toBe(true);
    unmount();

    render(<Demo mode="over" />);
    await settle();
    fireEvent.click(document.querySelector('a[href="/a"]')!);
    await settle();
    expect(sidebar().open).toBe(false);
  });

  it('a nested sidebar\'s toggle does not toggle the outer one', async () => {
    render(
      <Sidebar id="outer" nav={<p>Outer</p>}>
        <Sidebar id="inner" side="right" nav={<p>Inner</p>}>
          <p>Page</p>
        </Sidebar>
      </Sidebar>,
    );
    await settle();
    fireEvent.click(sidebar('inner').querySelector('[data-sidebar-toggle]')!);
    await settle();
    expect(sidebar('inner').open).toBe(false);
    expect(sidebar('outer').open).toBe(true);
  });
});

describe('pf-sidebar and the page', () => {
  it('publishes the room it takes, for fixed elements in the page', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.style.width === '16rem' ? 256 : this.style.width === 'var(--pf-sidebar-rail)' ? 56 : parseFloat(this.style.width) || 0;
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
      <Sidebar id="editor" side="right" collapsible="offcanvas" nav={<><button>Field</button><dialog open><button>In dialog</button></dialog></>}>
        <p>Page</p>
      </Sidebar>,
    );
    await settle();
    const el = sidebar('editor');
    (document.querySelector('dialog button') as HTMLButtonElement).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(true);

    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document, { key: 'Escape' });
    await settle();
    expect(el.open).toBe(true); // the focus is not in it

    (document.querySelector('nav button:not([data-sidebar-toggle])') as HTMLButtonElement).focus();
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

  it('renders a separator only when resizable, and arrow keys, Home and End resize within bounds', async () => {
    const onResize = vi.fn();
    render(<Demo resizable minWidth="200px" maxWidth="400px" storageKey="test-width" onResize={onResize} />);
    await settle();
    const handle = sidebar().querySelector<HTMLElement>('.pf-sidebar__resize')!;
    expect(handle).toHaveAttribute('role', 'separator');
    expect(handle).toHaveAttribute('aria-label', 'Resize Sidebar');
    const nav = sidebar().querySelector('nav')!;
    const width = () => nav.style.getPropertyValue('--pf-sidebar-width');

    fireEvent.keyDown(handle, { key: 'End' });
    expect(width()).toBe('400px');
    expect(onResize).toHaveBeenLastCalledWith(400);
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(width()).toBe('384px');
    fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true });
    expect(width()).toBe('380px');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(width()).toBe('200px');
    expect(localStorage.getItem('test-width')).toBe('200');
    expect(handle).toHaveAttribute('aria-valuenow', '200');
  });

  it('restores the remembered width, and hides the handle while collapsed', async () => {
    localStorage.setItem('test-width', '300');
    render(<Demo resizable minWidth="200px" maxWidth="400px" storageKey="test-width" />);
    await settle();
    const nav = sidebar().querySelector('nav')!;
    expect(nav.style.getPropertyValue('--pf-sidebar-width')).toBe('300px');
    sidebar().close();
    await settle();
    expect(nav.querySelector('.pf-sidebar__resize')).toHaveProperty('hidden', true);
  });

  it('max-width="none" stops only at the space the sidebar is in', async () => {
    render(<Demo resizable minWidth="200px" maxWidth="none" style={{ width: '700px' }} />);
    await settle();
    const handle = sidebar().querySelector<HTMLElement>('.pf-sidebar__resize')!;
    fireEvent.keyDown(handle, { key: 'End' });
    expect(sidebar().querySelector('nav')!.style.getPropertyValue('--pf-sidebar-width')).toBe('700px');
  });

  it('new bounds clamp the width without forgetting the chosen one, and turning resizing off drops it', async () => {
    const { rerender } = render(<Demo resizable minWidth="200px" maxWidth="400px" storageKey="test-width" />);
    await settle();
    const nav = sidebar().querySelector('nav')!;
    const width = () => nav.style.getPropertyValue('--pf-sidebar-width');
    fireEvent.keyDown(sidebar().querySelector('.pf-sidebar__resize')!, { key: 'End' });
    expect(width()).toBe('400px');

    rerender(<Demo resizable minWidth="200px" maxWidth="300px" storageKey="test-width" />);
    await settle();
    expect(width()).toBe('300px');
    expect(localStorage.getItem('test-width')).toBe('400');
    rerender(<Demo resizable minWidth="200px" maxWidth="500px" storageKey="test-width" />);
    await settle();
    expect(width()).toBe('400px');

    rerender(<Demo minWidth="200px" maxWidth="500px" storageKey="test-width" />);
    await settle();
    expect(width()).toBe('');
    expect(nav.querySelector('.pf-sidebar__resize')).toBeNull();
  });

  it('warns when two resizable sidebars share a storage key', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Sidebar id="one" nav={null} resizable storageKey="shared" />
        <Sidebar id="two" nav={null} resizable storageKey="shared" />
      </>,
    );
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"shared"');
  });
});
