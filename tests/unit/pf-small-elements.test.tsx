import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-menu';
import '../../elements/components/pf-removable-chip';
import '../../elements/components/pf-reload-button';
import '../../elements/components/pf-search';
import type { PfMenu } from '../../elements/components/pf-menu';
import type { PfRemovableChip } from '../../elements/components/pf-removable-chip';
import type { PfReloadButton, ReloadDetail } from '../../elements/components/pf-reload-button';
import type { PfSearch } from '../../elements/components/pf-search';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const key = (target: Element, k: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));

describe('pf-menu', () => {
  /** happy-dom has no popover API: stand in for it. */
  const mount = async (markup = '<pf-menu-item value="edit">Edit</pf-menu-item><pf-menu-item disabled>Delete</pf-menu-item><hr><pf-menu-item>Duplicate</pf-menu-item><pf-menu-item>Download</pf-menu-item>') => {
    document.body.innerHTML = `<pf-menu label="Actions"><span slot="trigger">Actions</span>${markup}</pf-menu>`;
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
    const items = [...el.querySelectorAll('pf-menu-item')] as HTMLElement[];
    return { el, trigger, menu, items, isOpen: () => open };
  };
  const settle = async (el: PfMenu) => { await el.updateComplete; await el.updateComplete; };

  it('keeps the trigger and items in the server HTML', () => {
    expect(renderToString(<pf-menu label="More"><span slot="trigger">More</span><pf-menu-item>Edit</pf-menu-item></pf-menu>)).toBe(
      '<pf-menu label="More"><span slot="trigger">More</span><pf-menu-item>Edit</pf-menu-item></pf-menu>',
    );
  });

  it('is a menu button: the button controls a role="menu", and items are menuitems', async () => {
    const { trigger, menu, items } = await mount();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(menu.id);
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.getAttribute('aria-label')).toBe('Actions');
    expect(items.map((i) => i.getAttribute('role'))).toEqual(['menuitem', 'menuitem', 'menuitem', 'menuitem']);
    expect(items[1].getAttribute('aria-disabled')).toBe('true');
    // The trigger has text, so `label` doesn't override its name.
    expect(trigger.hasAttribute('aria-label')).toBe(false);
  });

  it('names an icon-only trigger by label', async () => {
    document.body.innerHTML = '<pf-menu label="More actions"><svg slot="trigger"></svg><pf-menu-item>Edit</pf-menu-item></pf-menu>';
    const el = document.querySelector('pf-menu') as PfMenu;
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="trigger"]')!.getAttribute('aria-label')).toBe('More actions');
  });

  it('opens on a click with the first item focused, and Up opens on the last', async () => {
    const { el, trigger, items, isOpen } = await mount();
    trigger.click();
    await settle(el);
    expect(isOpen()).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(items[0]);
    key(items[0], 'Escape');
    await settle(el);
    expect(isOpen()).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(trigger);
    key(trigger, 'ArrowUp');
    await settle(el);
    expect(document.activeElement).toBe(items[3]);
  });

  it('moves with the arrows (wrapping, skipping disabled items), Home and End', async () => {
    const { el, trigger, items } = await mount();
    trigger.click();
    await settle(el);
    key(items[0], 'ArrowDown');
    expect(document.activeElement).toBe(items[2]); // Delete is disabled
    key(items[2], 'End');
    expect(document.activeElement).toBe(items[3]);
    key(items[3], 'ArrowDown');
    expect(document.activeElement).toBe(items[0]);
    key(items[0], 'ArrowUp');
    expect(document.activeElement).toBe(items[3]);
    key(items[3], 'Home');
    expect(document.activeElement).toBe(items[0]);
  });

  it('typeahead: a letter moves to the next item starting with it, letters typed together match a word', async () => {
    vi.useFakeTimers();
    const { el, trigger, items } = await mount();
    trigger.click();
    await settle(el);
    key(items[0], 'd');
    expect(document.activeElement).toBe(items[2]); // Duplicate
    key(items[2], 'd');
    expect(document.activeElement).toBe(items[3]); // a second d cycles: Download
    vi.advanceTimersByTime(600);
    key(items[3], 'd');
    key(document.activeElement!, 'o');
    expect(document.activeElement).toBe(items[3]); // "do": Download
  });

  it('choosing an item fires pf-select and closes; cancelling keeps it open', async () => {
    const { el, trigger, items, isOpen } = await mount();
    const onSelect = vi.fn();
    el.addEventListener('pf-select', onSelect);
    trigger.click();
    await settle(el);
    key(items[0], 'Enter');
    await settle(el);
    expect(onSelect.mock.calls[0][0].detail.value).toBe('edit');
    expect(isOpen()).toBe(false);

    el.addEventListener('pf-select', (e) => e.preventDefault(), { once: true });
    trigger.click();
    await settle(el);
    items[2].click();
    await settle(el);
    expect(onSelect.mock.calls[1][0].detail.value).toBe('Duplicate');
    expect(isOpen()).toBe(true);
  });

  it('ignores disabled items', async () => {
    const { el, trigger, items } = await mount();
    const onSelect = vi.fn();
    el.addEventListener('pf-select', onSelect);
    trigger.click();
    await settle(el);
    items[1].click();
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('pf-removable-chip', () => {
  const mount = async () => {
    document.body.innerHTML =
      '<ul><li><pf-removable-chip value="ts">TypeScript</pf-removable-chip></li><li><pf-removable-chip>Lit</pf-removable-chip></li><li><pf-removable-chip>CSS</pf-removable-chip></li></ul>';
    const chips = [...document.querySelectorAll('pf-removable-chip')] as PfRemovableChip[];
    await Promise.all(chips.map((c) => c.updateComplete));
    const button = (chip: PfRemovableChip) => chip.shadowRoot!.querySelector<HTMLButtonElement>('[part="remove"]')!;
    return { chips, button };
  };

  it('keeps its text in the server HTML', () => {
    expect(renderToString(<pf-removable-chip>Lit</pf-removable-chip>)).toBe('<pf-removable-chip>Lit</pf-removable-chip>');
  });

  it('names the button after the chip', async () => {
    const { chips, button } = await mount();
    expect(button(chips[0]).getAttribute('aria-label')).toBe('Remove TypeScript');
  });

  it('removes itself and its list item, fires pf-remove and moves focus to the next chip', async () => {
    const { chips, button } = await mount();
    const onRemove = vi.fn();
    document.addEventListener('pf-remove', onRemove);
    button(chips[0]).click();
    expect(onRemove.mock.calls[0][0].detail.value).toBe('ts');
    expect(chips[0].hidden).toBe(true);
    expect(chips[0].parentElement!.hidden).toBe(true);
    expect(chips[1].shadowRoot!.activeElement).toBe(button(chips[1]));
    document.removeEventListener('pf-remove', onRemove);
  });

  it('Delete and Backspace remove it; the last chip passes focus back', async () => {
    const { chips, button } = await mount();
    key(button(chips[2]), 'Backspace');
    expect(chips[2].hidden).toBe(true);
    expect(chips[1].shadowRoot!.activeElement).toBe(button(chips[1]));
  });

  it('a page that cancels pf-remove keeps the chip (it drops it from its own state)', async () => {
    const { chips, button } = await mount();
    chips[1].addEventListener('pf-remove', (e) => e.preventDefault());
    button(chips[1]).click();
    expect(chips[1].hidden).toBe(false);
  });

  it('disabled: no button', async () => {
    document.body.innerHTML = '<pf-removable-chip disabled>Fixed</pf-removable-chip>';
    const chip = document.querySelector('pf-removable-chip') as PfRemovableChip;
    await chip.updateComplete;
    expect(chip.shadowRoot!.querySelector('[part="remove"]')).toBeNull();
  });
});

describe('pf-reload-button', () => {
  const mount = async (markup = '<pf-reload-button>Refresh</pf-reload-button>') => {
    document.body.innerHTML = markup;
    const el = document.querySelector('pf-reload-button') as PfReloadButton;
    await el.updateComplete;
    await el.updateComplete;
    const button = el.shadowRoot!.querySelector('button')!;
    const status = () => el.shadowRoot!.querySelector('[role="status"]')!.textContent;
    return { el, button, status };
  };

  it('keeps its label in the server HTML', () => {
    expect(renderToString(<pf-reload-button>Refresh</pf-reload-button>)).toBe('<pf-reload-button>Refresh</pf-reload-button>');
  });

  it('waits for the work handed to pf-reload, says so, then says it is done', async () => {
    vi.useFakeTimers();
    const { el, button, status } = await mount();
    let finish!: () => void;
    el.addEventListener('pf-reload', (e) => (e as CustomEvent<ReloadDetail>).detail.waitUntil(new Promise<void>((r) => (finish = r))));
    const onDone = vi.fn();
    el.addEventListener('pf-reloaded', onDone);
    button.click();
    await el.updateComplete;
    expect(el.state).toBe('busy');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(status()).toBe('Loading');
    button.click(); // a second press while busy does nothing
    finish();
    await vi.waitFor(() => expect(el.state).toBe('done'));
    await el.updateComplete;
    expect(status()).toBe('Updated');
    expect(onDone).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1600);
    await el.updateComplete;
    expect(el.state).toBe('idle');
  });

  it('runs its action and reports a failure', async () => {
    const { el, button, status } = await mount();
    el.action = () => Promise.reject(new Error('offline'));
    const onDone = vi.fn();
    el.addEventListener('pf-reloaded', onDone);
    button.click();
    await vi.waitFor(() => expect(el.state).toBe('error'));
    await el.updateComplete;
    expect(status()).toBe("Couldn't update");
    expect((onDone.mock.calls[0][0].detail.error as Error).message).toBe('offline');
  });

  it('an icon-only button is named by label', async () => {
    const { button } = await mount('<pf-reload-button label="Refresh feed"></pf-reload-button>');
    expect(button.getAttribute('aria-label')).toBe('Refresh feed');
  });
});

describe('pf-search', () => {
  const mount = async (markup = '<pf-search placeholder="Find"></pf-search>') => {
    document.body.innerHTML = markup;
    const el = document.querySelector('pf-search') as PfSearch;
    await el.updateComplete;
    const input = el.shadowRoot!.querySelector('input')!;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      await el.updateComplete;
    };
    return { el, input, type };
  };

  it('renders a labelled native search input', async () => {
    const { el, input } = await mount();
    const label = el.shadowRoot!.querySelector('label')!;
    expect(input.type).toBe('search');
    expect(label.htmlFor).toBe(input.id);
    expect(label.textContent).toBe('Search');
    expect(input.placeholder).toBe('Find');
  });

  it('fires pf-search once typing pauses, only once per text', async () => {
    vi.useFakeTimers();
    const { el, type } = await mount();
    const onSearch = vi.fn();
    el.addEventListener('pf-search', onSearch);
    await type('l');
    await type('li');
    await type('lit');
    expect(onSearch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(260);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch.mock.calls[0][0].detail.value).toBe('lit');
    expect(el.value).toBe('lit');
    await type('lit');
    vi.advanceTimersByTime(260);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('Enter searches at once; Esc clears, then lets the next Esc through', async () => {
    vi.useFakeTimers();
    const { el, input, type } = await mount();
    const onSearch = vi.fn();
    el.addEventListener('pf-search', onSearch);
    await type('css');
    key(input, 'Enter');
    expect(onSearch.mock.calls.at(-1)![0].detail.value).toBe('css');
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    key(input, 'Escape');
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(onSearch.mock.calls.at(-1)![0].detail.value).toBe('');
    expect(outer).not.toHaveBeenCalled();
    key(input, 'Escape');
    expect(outer).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outer);
  });

  it('shows a clear button only with text', async () => {
    const { el, type } = await mount();
    expect(el.shadowRoot!.querySelector('[part="clear"]')).toBeNull();
    await type('a');
    const clear = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="clear"]')!;
    expect(clear.getAttribute('aria-label')).toBe('Clear search');
    clear.click();
    await el.updateComplete;
    expect(el.value).toBe('');
  });
});

describe('pf-reload-button and pf-search, more', () => {
  it('reload button: a dot while there are updates, named in the label, coloured by severity', async () => {
    document.body.innerHTML = '<pf-reload-button label="Reload" has-updates updates-severity="warning"></pf-reload-button>';
    const el = document.querySelector('pf-reload-button') as PfReloadButton;
    await el.updateComplete;
    await el.updateComplete;
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="dot"]')).not.toBeNull();
    expect(el.getAttribute('updates-severity')).toBe('warning');
    expect(root.querySelector('button')!.getAttribute('aria-label')).toBe('Reload, Updates available');
    // Icon-only: its name in a tooltip.
    expect(root.querySelector('pf-tooltip')!.textContent!.trim()).toBe('Reload, Updates available');
    el.hasUpdates = false;
    await el.updateComplete;
    expect(root.querySelector('[part="dot"]')).toBeNull();
    expect(root.querySelector('button')!.getAttribute('aria-label')).toBe('Reload');
  });

  it('reload button with text: no tooltip, and the updates are read after the text', async () => {
    document.body.innerHTML = '<pf-reload-button has-updates>Refresh</pf-reload-button>';
    const el = document.querySelector('pf-reload-button') as PfReloadButton;
    await el.updateComplete;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('pf-tooltip')).toBeNull();
    expect(el.shadowRoot!.querySelector('button .sr')!.textContent).toBe(', Updates available');
  });

  it('search: hint text describes the input; info text sits in a tooltip on an info button', async () => {
    document.body.innerHTML = '<pf-search hint-text="Names or tags" info-text="Searches published work only"></pf-search>';
    const el = document.querySelector('pf-search') as PfSearch;
    await el.updateComplete;
    const root = el.shadowRoot!;
    const input = root.querySelector('input')!;
    expect(root.getElementById(input.getAttribute('aria-describedby')!)!.textContent).toBe('Names or tags');
    const info = root.querySelector<HTMLButtonElement>('[part="info"]')!;
    expect(info.getAttribute('aria-label')).toBe('More information');
    expect(info.closest('pf-tooltip')!.textContent).toContain('Searches published work only');
  });
});
