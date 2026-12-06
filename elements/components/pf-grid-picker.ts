import { PfEnhancer } from '../base';
import { nextIndex } from './keys';

/**
 * @category Form
 * @description Enhances a server-rendered grid of radio buttons (a position picker): arrow keys
 * move the selection in two dimensions, Home and End go to the ends of the row (with Ctrl, of the
 * grid). The cells are buttons, so they work by click before any JavaScript. The selection dot
 * slides between cells in CSS (pf-grid-picker.css).
 * @slot - A `[role=radiogroup]` of `button[role=radio]` in row order, with `--cols` set.
 * @prop cols - Columns in the grid (default: the group's `--cols`, else 12).
 */
export class PfGridPicker extends PfEnhancer {
  static override properties = { cols: { type: Number } };
  declare cols: number | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKey);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKey);
  }

  #onKey = (event: KeyboardEvent): void => {
    const cells = [...this.querySelectorAll<HTMLElement>('[role="radio"]')];
    const current = (event.target as Element).closest?.('[role="radio"]');
    const group = this.querySelector<HTMLElement>('[role="radiogroup"]');
    const cols = this.cols || Number(group?.style.getPropertyValue('--cols')) || 12;
    const next = nextIndex(event.key, cells.indexOf(current as HTMLElement), cells.length, { cols, ctrl: event.ctrlKey || event.metaKey });
    if (next === null) return;
    event.preventDefault();
    cells[next].focus();
    if (cells[next] !== current) cells[next].click();
  };
}
if (!customElements.get('pf-grid-picker')) customElements.define('pf-grid-picker', PfGridPicker);
