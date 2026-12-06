import { PfEnhancer } from '../base';
import { rangeProgress } from './pf-slider-progress';

export { rangeProgress };

/**
 * @category Form
 * @description Enhances a server-rendered range input (`pf-field` markup): keeps the filled track
 * (`--pf-progress`) and the value readout (`.pf-field__value`) in step while dragging, so a slider in plain
 * HTML behaves like the React one. The server renders the starting fill, so it's right before any
 * JavaScript.
 * @slot - A `label.pf-field` with an `input[type=range]` and an optional `.pf-field__value`
 * readout. Use a `span` for the readout, not `output`: a label names the first labellable element
 * inside it, and `output` is one.
 * @example
 * <pf-slider>
 *   <label class="pf-field pf-field--range">
 *     <span>Volume</span><span class="pf-field__value" aria-hidden="true">50</span>
 *     <input class="pf-field__control" type="range" min="0" max="100" value="50" style="--pf-progress: 50%">
 *   </label>
 * </pf-slider>
 */
export class PfSlider extends PfEnhancer {
  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('input', this.#sync);
    this.#sync();
  }

  /** Again after the first update: while HTML is being parsed, children arrive after connect. */
  protected override firstUpdated(): void {
    this.#sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('input', this.#sync);
  }

  #sync = (): void => {
    const input = this.querySelector<HTMLInputElement>('input[type="range"]');
    if (!input) return;
    input.style.setProperty('--pf-progress', rangeProgress(input));
    const readout = this.querySelector('.pf-field__value');
    if (!readout) return;
    // Update the existing text node rather than replacing it: React may own it and update it later.
    const text = readout.firstChild;
    if (text?.nodeType === Node.TEXT_NODE) (text as Text).data = input.value;
    else readout.textContent = input.value;
  };
}
if (!customElements.get('pf-slider')) customElements.define('pf-slider', PfSlider);
