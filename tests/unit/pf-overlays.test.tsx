import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-dialog';
import type { PfDialog, PfSidePanel } from '../../elements/components/pf-dialog';
import { ToasterService, toasterAt } from '../../elements/components/toaster';
import { useToast } from '../../lib/toast';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 2; i++) {
      await Promise.all([...document.querySelectorAll('pf-dialog, pf-side-panel, pf-toaster')].map((el) => (el as PfDialog).updateComplete));
      await Promise.resolve(); // no timers: the toast tests use fake ones
    }
  });

const dialogOf = (host: Element) => host.shadowRoot!.querySelector('dialog')!;
const part = (host: Element, name: string) => host.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

describe('pf-dialog', () => {
  /** A page that keeps the open state, mirroring the element's pf-toggle (React 19 binds onpf-toggle). */
  function Harness({ onClose }: { onClose?: (reason: string) => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <pf-dialog
          open={open || undefined}
          heading="Save theme"
          subheading="Name it"
          onpf-close={(e: CustomEvent<{ reason: string }>) => onClose?.(e.detail.reason)}
          onpf-toggle={(e: CustomEvent<{ open: boolean }>) => setOpen(e.detail.open)}
        >
          <p>Body</p>
          <div slot="footer">
            <button onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </pf-dialog>
      </>
    );
  }

  it("renders its parts itself: header (title, subtitle, close), body, footer; named by its title", async () => {
    render(<Harness />);
    await settle();
    const host = document.querySelector('pf-dialog')!;
    expect(part(host, 'title')).toHaveTextContent('Save theme');
    expect(part(host, 'subtitle')).toHaveTextContent('Name it');
    expect(part(host, 'close')).toHaveAttribute('aria-label', 'Close');
    expect(part(host, 'footer')).not.toHaveAttribute('hidden');
    expect(dialogOf(host)).toHaveAttribute('aria-labelledby', 'title');
    expect(host.shadowRoot!.querySelector('slot[name="footer"]')).not.toBeNull();
  });

  it('opens modally and closes itself on Esc, telling the page why; the page mirrors it', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const host = document.querySelector('pf-dialog') as PfDialog;
    fireEvent.click(screen.getByText('Open'));
    await settle();
    expect(dialogOf(host).open).toBe(true);
    const cancel = new Event('cancel', { cancelable: true });
    dialogOf(host).dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    await settle();
    expect(dialogOf(host).open).toBe(false);
    expect(onClose).toHaveBeenCalledWith('escape');
    // The page's state followed, so opening again works.
    fireEvent.click(screen.getByText('Open'));
    await settle();
    expect(dialogOf(host).open).toBe(true);
  });

  it('closes from its own close button with reason "button"', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByText('Open'));
    await settle();
    const host = document.querySelector('pf-dialog')!;
    fireEvent.click(part(host, 'close'));
    await settle();
    expect(dialogOf(host).open).toBe(false);
    expect(onClose).toHaveBeenCalledWith('button');
  });

  it('is an alertdialog when asked, ignores Esc when persistent, and a page can veto a close', async () => {
    render(
      <pf-dialog open alert persistent heading="Delete theme">
        <p>Sure?</p>
      </pf-dialog>,
    );
    await settle();
    const host = document.querySelector('pf-dialog') as PfDialog;
    expect(dialogOf(host)).toHaveAttribute('role', 'alertdialog');
    dialogOf(host).dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(dialogOf(host).open).toBe(true);
    host.addEventListener('pf-close', (e) => e.preventDefault());
    fireEvent.click(part(host, 'close'));
    await settle();
    expect(dialogOf(host).open).toBe(true);
  });

  it('a form with method="dialog" in its content closes it (forms don\'t see into the shadow root)', async () => {
    render(
      <pf-dialog open heading="Form">
        <form method="dialog">
          <button type="submit">OK</button>
        </form>
      </pf-dialog>,
    );
    await settle();
    const host = document.querySelector('pf-dialog') as PfDialog;
    const reasons: string[] = [];
    host.addEventListener('pf-close', (e) => reasons.push((e as CustomEvent).detail.reason));
    fireEvent.submit(document.querySelector('form')!);
    await settle();
    expect(host.open).toBe(false);
    expect(reasons).toEqual(['form']);
  });
});

describe('pf-side-panel', () => {
  it('is a modeless panel at the chosen edge and size, closed by Esc from inside', async () => {
    render(
      <pf-side-panel open side="left" size="md" heading="Filters">
        <p>Body</p>
      </pf-side-panel>,
    );
    await settle();
    const host = document.querySelector('pf-side-panel') as PfSidePanel;
    expect(host).toHaveAttribute('side', 'left');
    expect(host).toHaveAttribute('size', 'md');
    fireEvent.keyDown(screen.getByText('Body'), { key: 'Escape' });
    await settle();
    expect(dialogOf(host).open).toBe(false);
  });

  it('with a backdrop it opens modally and is named by its label', async () => {
    render(<pf-side-panel open backdrop label="Editor" hide-close />);
    await settle();
    const host = document.querySelector('pf-side-panel') as PfSidePanel;
    expect(dialogOf(host).open).toBe(true);
    expect(dialogOf(host)).toHaveAttribute('aria-label', 'Editor');
    expect(part(host, 'header')).toHaveAttribute('hidden');
    // Modal: Esc reaches it as the dialog's cancel, not as a key the panel handles.
    fireEvent.keyDown(dialogOf(host), { key: 'Escape' });
    await settle();
    expect(dialogOf(host).open).toBe(true);
  });
});

describe('pf-dialog without a framework', () => {
  const mount = () => {
    document.body.innerHTML = `
      <button data-dialog="plain">Open</button>
      <pf-dialog id="plain" heading="Plain"><button data-close>Close</button><p>Body</p></pf-dialog>`;
    return document.querySelector('pf-dialog') as PfDialog;
  };

  it('opens from a data-dialog trigger and closes itself, firing pf-close then pf-toggle', async () => {
    const el = mount();
    await settle();
    const events: string[] = [];
    el.addEventListener('pf-close', (e) => events.push(`close:${(e as CustomEvent).detail.reason}`));
    el.addEventListener('pf-toggle', (e) => events.push(`toggle:${(e as CustomEvent).detail.open}`));
    (document.querySelector('[data-dialog]') as HTMLElement).click();
    await settle();
    expect(el.dialog!.open).toBe(true);
    expect(el.hasAttribute('open')).toBe(true);
    (el.querySelector('[data-close]') as HTMLElement).click();
    await settle();
    expect(el.dialog!.open).toBe(false);
    expect(events).toEqual(['toggle:true', 'close:button', 'toggle:false']);
  });

  it("has the methods show, close, toggle", async () => {
    const el = mount();
    await settle();
    el.show();
    await settle();
    expect(el.dialog!.open).toBe(true);
    el.toggle();
    await settle();
    expect(el.dialog!.open).toBe(false);
    el.toggle();
    await settle();
    el.close();
    await settle();
    expect(el.open).toBe(false);
  });

  it('keeps open in step when the browser closes the dialog', async () => {
    const el = mount();
    await settle();
    el.show();
    await settle();
    el.dialog!.close();
    el.dialog!.dispatchEvent(new Event('close'));
    await settle();
    expect(el.open).toBe(false);
  });

  it('pf-toggle carries the reason it closed, once per change', async () => {
    const el = mount();
    await settle();
    const toggles: unknown[] = [];
    el.addEventListener('pf-toggle', (e) => toggles.push((e as CustomEvent).detail));
    el.show();
    await settle();
    (el.querySelector('[data-close]') as HTMLElement).click();
    await settle();
    el.show();
    await settle();
    el.close();
    await settle();
    el.close();
    await settle();
    expect(toggles).toEqual([{ open: true }, { open: false, reason: 'button' }, { open: true }, { open: false, reason: 'method' }]);
  });

  it('no-escape-close ignores Esc; no-backdrop-close leaves Esc working', async () => {
    const el = mount();
    el.noEscapeClose = true;
    el.show();
    await settle();
    el.dialog!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(el.open).toBe(true);
    el.noEscapeClose = false;
    el.noBackdropClose = true;
    el.dialog!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(el.open).toBe(false);
  });

  it('Enter and Space on a trigger that is not a native control toggle it; a button trigger toggles once', async () => {
    document.body.innerHTML = `
      <span role="button" tabindex="0" data-dialog="kbd">Open</span>
      <button data-dialog="kbd">Also open</button>
      <pf-dialog id="kbd" heading="Keys"><p>Body</p></pf-dialog>`;
    const el = document.querySelector('pf-dialog') as PfDialog;
    await settle();
    const span = document.querySelector('span')!;
    span.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();
    expect(el.open).toBe(true);
    span.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    await settle();
    expect(el.open).toBe(false);
    document.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();
    expect(el.open).toBe(false);
  });

  it('light-dismiss: a press outside a modeless one closes it with reason "outside"; inside and on its trigger do not', async () => {
    document.body.innerHTML = `
      <button data-dialog="ld">Open</button><p id="away">Away</p>
      <pf-dialog id="ld" heading="Light" modeless light-dismiss><p id="inside">Body</p></pf-dialog>`;
    const el = document.querySelector('pf-dialog') as PfDialog;
    await settle();
    const reasons: string[] = [];
    el.addEventListener('pf-close', (e) => reasons.push((e as CustomEvent).detail.reason));
    el.show();
    await settle();
    document.getElementById('inside')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    document.querySelector('button')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    await settle();
    expect(el.open).toBe(true);
    document.getElementById('away')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    await settle();
    expect(el.open).toBe(false);
    expect(reasons).toEqual(['outside']);
  });

  it('contained and no-scroll reflect; a contained dialog opens modeless', async () => {
    const el = mount();
    el.contained = true;
    el.noScroll = true;
    el.show();
    await settle();
    expect(el.hasAttribute('contained')).toBe(true);
    expect(el.hasAttribute('no-scroll')).toBe(true);
    expect(el.dialog!.open).toBe(true);
    expect(el.dialog!.matches(':modal')).toBe(false);
  });
});

describe('pf-toaster and the toaster service', () => {
  const toasts = () => [...document.querySelectorAll('pf-toaster')].flatMap((t) => [...t.shadowRoot!.querySelectorAll<HTMLElement>('[part="toast"]')]);

  it('renders a toast in a polite region in its corner, with only errors and warnings as alerts', async () => {
    ToasterService.show('success', 'Saved', { position: 'top-right', title: 'Theme' });
    ToasterService.error('Failed', { position: 'top-right' });
    await settle();
    const host = document.querySelector('pf-toaster')!;
    expect(host.getAttribute('position')).toBe('top-right');
    const region = part(host, 'region');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toContain('Theme');
    expect(region.textContent).toContain('Saved');
    expect(toasts().map((t) => t.getAttribute('role'))).toEqual([null, 'alert']);
    ToasterService.info('Elsewhere', { position: 'bottom-center' });
    await settle();
    expect(document.querySelectorAll('pf-toaster')).toHaveLength(2);
  });

  it('times out; focus inside holds it, and hover only with pauseOnHover', async () => {
    vi.useFakeTimers();
    const handle = ToasterService.show('info', 'Copied', { timeout: 3000, closeButton: true, pauseOnHover: true });
    const plain = ToasterService.show('info', 'Plain', { timeout: 3000 });
    await settle();
    const [held, other] = toasts();
    held.dispatchEvent(new Event('pointerenter'));
    other.dispatchEvent(new Event('pointerenter')); // no pauseOnHover: still runs
    act(() => vi.advanceTimersByTime(3000));
    await settle();
    expect(toasts().map((t) => t.dataset.id)).toEqual([String(handle.id)]);
    held.dispatchEvent(new Event('pointerleave'));
    const close = held.querySelector<HTMLButtonElement>('[part="close"]')!;
    close.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    act(() => vi.advanceTimersByTime(10000));
    await settle();
    expect(toasts()).toHaveLength(1);
    close.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    act(() => vi.advanceTimersByTime(3000));
    await settle();
    expect(toasts()).toHaveLength(0);
    await plain.dismiss(); // already gone: a no-op
  });

  it('dismisses with the close button, a tap, the handle or the action, and fires pf-dismiss', async () => {
    const onTrigger = vi.fn();
    const dismissed: number[] = [];
    const toaster = toasterAt('bottom-right');
    toaster.addEventListener('pf-dismiss', (e) => dismissed.push((e as CustomEvent).detail.id));
    const a = ToasterService.show('info', 'A', { timeout: 0, closeButton: true, dismissible: false });
    const b = ToasterService.show('info', 'B', { timeout: 0 });
    const c = ToasterService.show('info', 'C', { timeout: 0 });
    const d = ToasterService.show('warning', 'Deleted', { timeout: 0, action: { label: 'Undo', onTrigger } });
    await settle();
    const [ta, tb] = toasts();
    ta.click(); // not dismissible: stays
    ta.querySelector<HTMLElement>('[part="close"]')!.click();
    tb.click();
    await c.dismiss();
    toasts().at(-1)!.querySelector<HTMLElement>('[part="action"]')!.click();
    await settle();
    expect(onTrigger).toHaveBeenCalledOnce();
    expect(toasts()).toHaveLength(0);
    expect(dismissed.sort()).toEqual([a.id, b.id, c.id, d.id].sort());
  });

  it('useToast shows toasts with the site defaults: top right, a close button', async () => {
    function Trigger() {
      const { showSuccess } = useToast();
      return <button onClick={() => showSuccess('Code copied')}>Copy</button>;
    }
    render(<Trigger />);
    fireEvent.click(screen.getByText('Copy'));
    await vi.waitFor(() => expect(toasts()).toHaveLength(1));
    await settle();
    const host = document.querySelector('pf-toaster[position="top-right"]')!;
    expect(part(host, 'region').textContent).toContain('Code copied');
    expect(toasts()[0].querySelector('[part="close"]')!.getAttribute('aria-label')).toBe('Dismiss notification');
  });
});

describe('nested dialogs', () => {
  it('Esc in a dialog inside a side panel closes only the inner dialog', async () => {
    render(
      <pf-side-panel open label="Panel">
        <pf-dialog open label="Inner">
          <input aria-label="Name" />
        </pf-dialog>
      </pf-side-panel>,
    );
    await settle();
    const panel = document.querySelector('pf-side-panel')!;
    const inner = document.querySelector('pf-dialog')!;
    expect(dialogOf(panel).open && dialogOf(inner).open).toBe(true);
    // The key passes through the inner dialog first; the panel (modeless) must leave it alone.
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Name', hidden: true }), { key: 'Escape' });
    dialogOf(inner).dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(dialogOf(inner).open).toBe(false);
    expect(dialogOf(panel).open).toBe(true);
  });
});
