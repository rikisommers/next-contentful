import { afterEach, describe, it, expect, vi } from 'vitest';
import '../../elements/components/pf-menu';
import type { PfMenu, PfMenuItem } from '../../elements/components/pf-menu';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const key = (target: Element, k: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));

/** Mounts a menu; happy-dom has no popover API, so the menu's popover is stood in for. */
const mount = async (attrs = '', items = '<pf-menu-item value="a">Alpha</pf-menu-item><pf-menu-item value="b">Beta</pf-menu-item>', before = '') => {
  document.body.innerHTML = `${before}<pf-menu label="Actions" ${attrs}><span slot="trigger">Actions</span>${items}</pf-menu>`;
  const el = document.querySelector('pf-menu') as PfMenu;
  await el.updateComplete;
  const trigger = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="trigger"]')!;
  const menu = el.shadowRoot!.querySelector<HTMLElement>('[part="menu"]')!;
  let open = false;
  const toggle = (state: boolean) => {
    open = state;
    menu.dispatchEvent(Object.assign(new Event('toggle'), { newState: state ? 'open' : 'closed' }));
  };
  menu.showPopover = vi.fn(() => toggle(true));
  menu.hidePopover = vi.fn(() => toggle(false));
  const matches = menu.matches.bind(menu);
  menu.matches = (selector: string) => (selector === ':popover-open' ? open : matches(selector));
  const list = () => [...el.querySelectorAll<PfMenuItem>('pf-menu-item')];
  const settle = async () => {
    await el.updateComplete;
    for (const item of list()) await item.updateComplete;
    await el.updateComplete;
  };
  await settle();
  return { el, trigger, menu, list, settle, isOpen: () => open };
};

describe('pf-menu options', () => {
  it('items render an icon, a label and actions, and mark the active one', async () => {
    const { list, settle, el } = await mount('', '<pf-menu-item label="Copy"><svg slot="icon"></svg><kbd slot="actions">⌘C</kbd></pf-menu-item><pf-menu-item active>Paste</pf-menu-item>');
    const [copy, paste] = list();
    expect(copy.shadowRoot!.querySelector('[part="label"]')!.textContent).toContain('Copy');
    expect(copy.shadowRoot!.querySelector('slot[name="icon"]')).not.toBeNull();
    expect(copy.shadowRoot!.querySelector('slot[name="actions"]')).not.toBeNull();
    expect(copy.value).toBe('Copy');
    expect(paste.getAttribute('aria-current')).toBe('true');
    expect(paste.dataset.state).toBe('active');
    el.menuRole = 'listbox';
    await settle();
    expect(paste.getAttribute('role')).toBe('option');
    expect(paste.getAttribute('aria-selected')).toBe('true');
    expect(copy.getAttribute('aria-selected')).toBe('false');
    expect(el.shadowRoot!.querySelector('[part="menu"]')!.getAttribute('role')).toBe('listbox');
  });

  it('opens on the active item', async () => {
    const { trigger, list, settle } = await mount('', '<pf-menu-item>One</pf-menu-item><pf-menu-item active>Two</pf-menu-item>');
    trigger.click();
    await settle();
    expect(document.activeElement).toBe(list()[1]);
  });

  it('keep-open stays open when an item is chosen', async () => {
    const { el, trigger, list, settle, isOpen } = await mount('keep-open');
    const onSelect = vi.fn();
    el.addEventListener('pf-select', onSelect);
    trigger.click();
    await settle();
    list()[0].click();
    list()[1].click();
    await settle();
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(isOpen()).toBe(true);
  });

  it('persistent: a manual popover that keeps focus where it is, closing only on the trigger or Esc', async () => {
    const { el, trigger, menu, list, settle, isOpen } = await mount('persistent');
    expect(menu.getAttribute('popover')).toBe('manual');
    trigger.focus();
    trigger.click();
    await settle();
    expect(isOpen()).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(trigger); // focus didn't move
    list()[0].click();
    await settle();
    expect(isOpen()).toBe(true);
    key(trigger, 'Escape');
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('disabled: the button is disabled and nothing opens it', async () => {
    const { el, trigger, settle, isOpen } = await mount('disabled');
    expect(trigger.disabled).toBe(true);
    el.show();
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('toggle() opens and closes; pf-toggle reports it', async () => {
    const { el, settle, isOpen } = await mount();
    const onToggle = vi.fn();
    el.addEventListener('pf-toggle', (e) => onToggle((e as CustomEvent).detail.open));
    el.toggle();
    await settle();
    expect(isOpen()).toBe(true);
    el.toggle();
    await settle();
    expect(isOpen()).toBe(false);
    expect(onToggle.mock.calls.map((c) => c[0])).toEqual([true, false]);
  });

  it('hover opens it without moving focus, and closes after the pointer leaves', async () => {
    vi.useFakeTimers();
    const { el, settle, isOpen } = await mount('trigger="hover"');
    el.dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    expect(isOpen()).toBe(true);
    el.dispatchEvent(new MouseEvent('mouseleave'));
    el.dispatchEvent(new MouseEvent('mouseenter')); // back in time: stays open
    vi.advanceTimersByTime(300);
    await settle();
    expect(isOpen()).toBe(true);
    el.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(300);
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('trigger-id: the page’s own elements open it and say so, including ones added later', async () => {
    const { el, trigger, settle, isOpen } = await mount('trigger-id="row-actions"', undefined, '<button data-menu="row-actions" id="first">Row</button>');
    const first = document.getElementById('first')!;
    expect(first.getAttribute('aria-haspopup')).toBe('menu');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    first.click();
    await settle();
    expect(isOpen()).toBe(true);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    first.click();
    await settle();
    expect(isOpen()).toBe(false);
    const late = document.createElement('button');
    late.dataset.menu = 'row-actions';
    document.body.append(late);
    late.click();
    await settle();
    expect(isOpen()).toBe(true);
    expect(el.pageTriggers).toHaveLength(2);
    expect(trigger.isConnected).toBe(true); // rendered, but hidden by CSS
  });

  it('passes width, max-height and offsets to the menu', async () => {
    const { menu } = await mount('width="18rem" max-height="12rem" offset-x="8" offset-y="2" align="end"');
    const style = menu.getAttribute('style')!;
    expect(style).toContain('--_width:18rem');
    expect(style).toContain('--_max-height:12rem');
    expect(style).toContain('--_ox:8px');
    expect(style).toContain('--_oy:2px');
  });
});
