import { PfEnhancer } from '../base';

/**
 * @category Overlays
 * @description Opens and closes a server-rendered native `<dialog>`. Modal dialogs use
 * `showModal()`: the page behind is inert, focus stays inside, Esc and a click on the backdrop ask
 * to close. Non-modal dialogs (side panels you keep using the page beside) use `show()`, and Esc
 * inside them asks to close. The dialog never closes itself: it fires `pf-close` and waits for
 * `open` to change, so the owner stays in charge. Enter and exit animations are CSS
 * (pf-overlays.css).
 * @slot - One `dialog.pf-dialog`. Buttons with `data-close` inside it ask to close.
 * @prop open - Whether the dialog is open.
 * @prop modeless - Open with `show()` instead of `showModal()`: a panel beside the page. Booleans
 * default to off, as in HTML, so a framework that leaves out false values still gets a modal.
 * @event pf-close - The user asked to close (Esc, backdrop or a `data-close` button).
 */
export class PfDialog extends PfEnhancer {
  static override properties = { open: { type: Boolean }, modeless: { type: Boolean } };
  declare open: boolean;
  declare modeless: boolean;

  constructor() {
    super();
    this.open = false;
    this.modeless = false;
  }

  get dialog(): HTMLDialogElement | null {
    return this.querySelector('dialog');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('cancel', this.#onCancel, true);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('click', this.#onClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('cancel', this.#onCancel, true);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('click', this.#onClick);
  }

  protected override updated(): void {
    const dialog = this.dialog;
    if (!dialog) return;
    if (this.open && !dialog.open) {
      if (!this.modeless && typeof dialog.showModal === 'function') dialog.showModal();
      else if (typeof dialog.show === 'function') dialog.show();
      else dialog.setAttribute('open', '');
    } else if (!this.open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }

  /** Events from a dialog nested inside this one belong to that dialog. */
  #ours(event: Event): boolean {
    return (event.target as Element).closest?.('pf-dialog') === this;
  }

  #requestClose(): void {
    // Not bubbling: a dialog nested inside another must not ask the outer one to close.
    this.dispatchEvent(new CustomEvent('pf-close'));
  }

  /** Esc on a modal dialog: the browser would close it; let the owner decide instead. */
  #onCancel = (event: Event): void => {
    if (event.target !== this.dialog) return;
    event.preventDefault();
    this.#requestClose();
  };

  /** Esc in a non-modal dialog (the browser does nothing there). */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.modeless && this.open && this.#ours(event)) {
      event.preventDefault();
      this.#requestClose();
    }
  };

  #onClick = (event: MouseEvent): void => {
    if (!this.#ours(event)) return;
    const target = event.target as Element;
    if (target.closest?.('[data-close]')) {
      this.#requestClose();
      return;
    }
    // A click on the modal's backdrop lands on the dialog itself, outside its box.
    const dialog = this.dialog;
    if (!this.modeless && dialog && target === dialog) {
      const r = dialog.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
      if (!inside) this.#requestClose();
    }
  };
}
if (!customElements.get('pf-dialog')) customElements.define('pf-dialog', PfDialog);
