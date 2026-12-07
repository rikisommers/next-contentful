import { PfEnhancer } from './base';

/** Why a dialog is closing (ATUI's `AtDialogCloseReason`). */
export type DialogCloseReason = 'escape' | 'backdrop' | 'button' | 'method' | 'form';

/**
 * @category Overlays
 * @description A dialog or side panel on a server-rendered native `<dialog>` (ATUI's `at-dialog`
 * and `at-side-panel`). Modal dialogs use `showModal()`: the page behind is inert and focus stays
 * inside. `modeless` ones use `show()`, for a panel the page stays usable beside. Esc, a click on
 * the backdrop (modal only) and `data-close` buttons ask to close with a cancelable `pf-close`: if
 * nothing cancels it, the dialog closes itself, so it works in plain HTML; a framework that owns
 * the state cancels it and sets `open` instead. Elements with `data-dialog="<id>"` anywhere in the
 * page toggle the dialog with that `id`. Enter and exit animations are CSS (pf-overlays.css).
 * @slot - One `dialog.pf-dialog`, optionally with `.pf-dialog__header` (`__title`, `__subtitle`,
 * `__actions`, `__close`), `.pf-dialog__body` and `.pf-dialog__footer`. Buttons with `data-close`
 * inside it ask to close.
 * @prop open - Whether the dialog is open. Reflected.
 * @prop modeless - Open with `show()` instead of `showModal()`: no backdrop, the page stays usable.
 * Booleans default to off, as in HTML, so a framework that leaves out false values gets a modal.
 * @prop persistent - Esc and the backdrop don't ask to close (an unsaved-changes guard); `data-close`
 * buttons and `close()` still close it.
 * @event pf-close - Cancelable; `detail.reason` is `escape`, `backdrop` or `button`. Doesn't bubble,
 * so a dialog nested in another can't close the outer one.
 * @event pf-toggle - The dialog opened or closed, by any path; `detail.open`. Doesn't bubble.
 */
export class PfDialog extends PfEnhancer {
  static override properties = {
    open: { type: Boolean, reflect: true },
    modeless: { type: Boolean },
    persistent: { type: Boolean },
  };
  declare open: boolean;
  declare modeless: boolean;
  declare persistent: boolean;
  /** The open state last reported (or found on connect), so pf-toggle fires only for changes. */
  #reported: boolean | undefined;

  constructor() {
    super();
    this.open = false;
    this.modeless = false;
    this.persistent = false;
  }

  get dialog(): HTMLDialogElement | null {
    return this.querySelector('dialog');
  }

  /** Opens the dialog (ATUI `openDialog()`). */
  show(): void {
    this.open = true;
  }

  /** Closes the dialog without asking (ATUI `closeDialog()`). */
  close(): void {
    this.open = false;
  }

  /** ATUI `toggleDialog()`. */
  toggle(): void {
    this.open = !this.open;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#reported ??= this.open;
    this.addEventListener('cancel', this.#onCancel, true);
    this.addEventListener('close', this.#onNativeClose, true);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('click', this.#onClick);
    this.ownerDocument.addEventListener('click', this.#onTrigger);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('cancel', this.#onCancel, true);
    this.removeEventListener('close', this.#onNativeClose, true);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('click', this.#onClick);
    this.ownerDocument.removeEventListener('click', this.#onTrigger);
  }

  protected override updated(): void {
    const dialog = this.dialog;
    if (dialog) {
      if (this.open && !dialog.open) {
        if (!this.modeless && typeof dialog.showModal === 'function') dialog.showModal();
        else if (typeof dialog.show === 'function') dialog.show();
        else dialog.setAttribute('open', '');
      } else if (!this.open && dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    }
    // Only real changes: the state the element connected with is the starting point.
    if (this.#reported !== this.open) {
      this.#reported = this.open;
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open } }));
    }
  }

  /** Events from a dialog nested inside this one belong to that dialog. */
  #ours(event: Event): boolean {
    return (event.target as Element).closest?.('pf-dialog') === this;
  }

  #requestClose(reason: DialogCloseReason): void {
    const event = new CustomEvent('pf-close', { detail: { reason }, cancelable: true });
    if (this.dispatchEvent(event)) this.open = false;
  }

  /** Esc on a modal dialog: the browser would close it; ask first. */
  #onCancel = (event: Event): void => {
    if (event.target !== this.dialog) return;
    event.preventDefault();
    if (!this.persistent) this.#requestClose('escape');
  };

  /** Closed by the browser (a `<form method="dialog">`): keep `open` in step. */
  #onNativeClose = (event: Event): void => {
    if (event.target === this.dialog && this.open) this.open = false;
  };

  /** Esc in a non-modal dialog (the browser does nothing there). */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.modeless && this.open && !this.persistent && this.#ours(event)) {
      event.preventDefault();
      this.#requestClose('escape');
    }
  };

  #onClick = (event: MouseEvent): void => {
    if (!this.#ours(event)) return;
    const target = event.target as Element;
    if (target.closest?.('[data-close]')) {
      this.#requestClose('button');
      return;
    }
    // A click on the modal's backdrop lands on the dialog itself, outside its box.
    const dialog = this.dialog;
    if (!this.modeless && !this.persistent && dialog && target === dialog) {
      const r = dialog.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
      if (!inside) this.#requestClose('backdrop');
    }
  };

  /** A `data-dialog="<id>"` element anywhere toggles this dialog (ATUI `trigger_id`). */
  #onTrigger = (event: MouseEvent): void => {
    if (!this.id) return;
    const trigger = (event.target as Element).closest?.('[data-dialog]');
    if (trigger && trigger.getAttribute('data-dialog') === this.id && !this.contains(trigger)) this.toggle();
  };
}

if (!customElements.get('pf-dialog')) customElements.define('pf-dialog', PfDialog);

declare global {
  interface HTMLElementTagNameMap {
    'pf-dialog': PfDialog;
  }
}
