import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-dialog';
import '../../elements/components/pf-toast';
import type { PfDialog } from '../../elements/components/pf-dialog';
import Dialog from '../../components/base/dialog/dialog';
import SidePanel from '../../components/base/dialog/side-panel';
import Toast from '../../components/base/toast/toast';
import { ToastType } from '../../components/base/toast/toast-types';
import { ToastProvider, useToast } from '../../components/context/toastContext';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const settle = () => act(async () => {
  await Promise.all([...document.querySelectorAll('pf-dialog, pf-toast')].map((el) => (el as PfDialog).updateComplete));
});

describe('Dialog (pf-dialog)', () => {
  function Harness({ onClose }: { onClose?: (reason: string) => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <Dialog
          open={open}
          onClose={(reason) => {
            onClose?.(reason);
            setOpen(false);
          }}
          title="Save theme"
          subtitle="Name it"
          footer={<button onClick={() => setOpen(false)}>Cancel</button>}
        >
          <p>Body</p>
        </Dialog>
      </>
    );
  }

  it('renders ATUI\'s parts: header (title, subtitle, close), body, footer; named by its title', () => {
    render(<Harness />);
    const dialog = document.querySelector('dialog')!;
    expect(dialog.className).toContain('pf-dialog--center');
    expect(dialog.querySelector('.pf-dialog__header .pf-dialog__title')).toHaveTextContent('Save theme');
    expect(dialog.querySelector('.pf-dialog__subtitle')).toHaveTextContent('Name it');
    expect(dialog.querySelector('.pf-dialog__footer')).toHaveTextContent('Cancel');
    const title = dialog.querySelector('.pf-dialog__title')!;
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('opens modally and closes on Esc, telling the owner why', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const dialog = document.querySelector('dialog')!;
    fireEvent.click(screen.getByText('Open'));
    await settle();
    expect(dialog.open).toBe(true);
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    await settle();
    expect(dialog.open).toBe(false);
    expect(onClose).toHaveBeenCalledWith('escape');
  });

  it('closes from the header button with reason "button"', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByText('Open'));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Close', hidden: true }));
    await settle();
    expect(document.querySelector('dialog')!.open).toBe(false);
    expect(onClose).toHaveBeenCalledWith('button');
  });

  it('is an alertdialog when asked, and ignores Esc when persistent', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} role="alertdialog" persistent title="Delete theme">
        <p>Sure?</p>
      </Dialog>
    );
    await settle();
    const dialog = document.querySelector('dialog')!;
    expect(dialog).toHaveAttribute('role', 'alertdialog');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });
});

describe('SidePanel (pf-dialog)', () => {
  it('is a modeless panel at the chosen edge and size, closed by Esc from inside', async () => {
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <SidePanel open={open} onClose={() => setOpen(false)} side="left" size="md" title="Filters">
          <p>Body</p>
        </SidePanel>
      );
    }
    render(<Harness />);
    await settle();
    const host = document.querySelector('pf-dialog')!;
    const dialog = host.querySelector('dialog')!;
    expect((host as PfDialog).modeless).toBe(true);
    expect(dialog.className).toContain('pf-dialog--panel-left');
    expect(dialog.className).toContain('pf-dialog--md');
    fireEvent.keyDown(screen.getByText('Body'), { key: 'Escape' });
    await settle();
    expect(dialog.open).toBe(false);
  });

  it('is modal with a backdrop, and pushes the page aside while open', async () => {
    const { rerender } = render(<SidePanel open backdrop push size="sm" onClose={() => {}} ariaLabel="Editor" />);
    await settle();
    expect((document.querySelector('pf-dialog') as PfDialog).modeless).toBe(false);
    expect(document.querySelector('dialog')).toHaveAttribute('aria-label', 'Editor');
    expect(document.body.classList.contains('pf-pushed-right')).toBe(true);
    expect(document.body.style.getPropertyValue('--pf-push-width')).toBe('400px');
    rerender(<SidePanel open={false} backdrop push size="sm" onClose={() => {}} ariaLabel="Editor" />);
    expect(document.body.classList.contains('pf-pushed-right')).toBe(false);
  });
});

describe('pf-dialog without a framework', () => {
  const mount = () => {
    document.body.innerHTML = `
      <button data-dialog="plain">Open</button>
      <pf-dialog id="plain">
        <dialog class="pf-dialog"><button data-close>Close</button><p>Body</p></dialog>
      </pf-dialog>`;
    return document.querySelector('pf-dialog') as PfDialog;
  };

  it('opens from a data-dialog trigger and closes itself, firing pf-close then pf-toggle', async () => {
    const el = mount();
    const events: string[] = [];
    el.addEventListener('pf-close', (e) => events.push(`close:${(e as CustomEvent).detail.reason}`));
    el.addEventListener('pf-toggle', (e) => events.push(`toggle:${(e as CustomEvent).detail.open}`));
    (document.querySelector('[data-dialog]') as HTMLElement).click();
    await el.updateComplete;
    expect(el.dialog!.open).toBe(true);
    expect(el.hasAttribute('open')).toBe(true);
    (el.querySelector('[data-close]') as HTMLElement).click();
    await el.updateComplete;
    expect(el.dialog!.open).toBe(false);
    expect(events).toEqual(['toggle:true', 'close:button', 'toggle:false']);
  });

  it('has ATUI\'s methods: show, close, toggle', async () => {
    const el = mount();
    el.show();
    await el.updateComplete;
    expect(el.dialog!.open).toBe(true);
    el.toggle();
    await el.updateComplete;
    expect(el.dialog!.open).toBe(false);
    el.toggle();
    await el.updateComplete;
    el.close();
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('keeps open in step when a form closes the dialog natively', async () => {
    const el = mount();
    el.show();
    await el.updateComplete;
    el.dialog!.close();
    el.dialog!.dispatchEvent(new Event('close'));
    await el.updateComplete;
    expect(el.open).toBe(false);
  });
});

describe('Toast (pf-toast)', () => {
  it('dismisses itself after the timeout, paused while hovered', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Toast id={7} type={ToastType.SUCCESS} content="Copied" timeout={3000} onClose={onClose} />);
    await settle();
    const host = document.querySelector('pf-toast')!;
    act(() => vi.advanceTimersByTime(1000));
    host.dispatchEvent(new Event('pointerenter'));
    act(() => vi.advanceTimersByTime(10000));
    expect(onClose).not.toHaveBeenCalled();
    host.dispatchEvent(new Event('pointerleave'));
    act(() => vi.advanceTimersByTime(1999));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    await act(async () => {});
    expect(onClose).toHaveBeenCalledWith(7);
  });

  it('dismisses with its button, and only errors and warnings are alerts', async () => {
    const onClose = vi.fn();
    render(
      <>
        <Toast id={1} type={ToastType.ERROR} content="Failed" timeout={0} onClose={onClose} />
        <Toast id={2} type={ToastType.SUCCESS} content="Saved" timeout={0} />
      </>
    );
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss notification' })[0]);
    await act(async () => {});
    expect(onClose).toHaveBeenCalledWith(1);
  });
});

describe('ToastProvider', () => {
  it('keeps a status region ready and adds toasts to it', async () => {
    function Trigger() {
      const { showSuccess } = useToast();
      return <button onClick={() => showSuccess('Code copied')}>Copy</button>;
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    fireEvent.click(screen.getByText('Copy'));
    expect(region).toHaveTextContent('Code copied');
  });
});

describe('nested dialogs', () => {
  it('Esc in a dialog inside a side panel closes only the inner dialog', async () => {
    function Harness() {
      const [panel, setPanel] = useState(true);
      const [inner, setInner] = useState(true);
      return (
        <SidePanel open={panel} onClose={() => setPanel(false)} ariaLabel="Panel">
          <Dialog open={inner} onClose={() => setInner(false)} ariaLabel="Inner">
            <input aria-label="Name" />
          </Dialog>
        </SidePanel>
      );
    }
    render(<Harness />);
    await settle();
    const [panel, inner] = [...document.querySelectorAll('dialog')];
    expect(panel.open && inner.open).toBe(true);
    const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    screen.getByRole('textbox', { name: 'Name', hidden: true }).dispatchEvent(key);
    inner.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
    expect(inner.open).toBe(false);
    expect(panel.open).toBe(true);
  });
});
