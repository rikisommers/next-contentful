import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-dialog';
import '../../elements/components/pf-toast';
import type { PfDialog } from '../../elements/components/pf-dialog';
import Modal from '../../components/base/modal';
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

describe('Modal (pf-dialog)', () => {
  function Harness({ modal = true }: { modal?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <Modal isOpen={open} onClose={() => setOpen(false)} modal={modal} ariaLabel="Save theme">
          <p>Body</p>
        </Modal>
      </>
    );
  }

  it('opens the native dialog, named, and closes when asked with Esc', async () => {
    render(<Harness />);
    const dialog = document.querySelector('dialog')!;
    expect(dialog.open).toBe(false);
    fireEvent.click(screen.getByText('Open'));
    await settle();
    expect(dialog.open).toBe(true);
    expect(dialog).toHaveAttribute('aria-label', 'Save theme');
    // Esc on a modal fires cancel; pf-dialog turns it into pf-close and the owner closes it.
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    await settle();
    expect(dialog.open).toBe(false);
  });

  it('closes a non-modal panel with Esc from inside it, and with the close button', async () => {
    render(<Harness modal={false} />);
    fireEvent.click(screen.getByText('Open'));
    await settle();
    const dialog = document.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    fireEvent.keyDown(screen.getByText('Body'), { key: 'Escape' });
    await settle();
    expect(dialog.open).toBe(false);
    fireEvent.click(screen.getByText('Open'));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog', hidden: true }));
    await settle();
    expect(dialog.open).toBe(false);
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
        <Modal isOpen={panel} onClose={() => setPanel(false)} modal={false} ariaLabel="Panel" bodyClass="">
          <Modal isOpen={inner} onClose={() => setInner(false)} ariaLabel="Inner" bodyClass="">
            <input aria-label="Name" />
          </Modal>
        </Modal>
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
