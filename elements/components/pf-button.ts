import { PfEnhancer, cssVar } from '../base';
import { playSound } from '../../lib/audio';

/**
 * @category Buttons
 * @description Enhances a server-rendered `<button>` or `<a>` (class `pf-button`). The control
 * works and is styled by CSS before any JavaScript, including the hover wipe; this element adds
 * the theme's click sound. Sound settings come from the theme's CSS variables (`--audio-enabled`,
 * `--audio-volume`, `--audio-primary-button`), so outside the site it stays silent.
 * @slot - One `button.pf-button` or `a.pf-button`.
 * @prop sound - A sound name (lib/audio.ts) instead of the theme's primary button sound.
 * @example
 * <pf-button><a class="pf-button pf-button--primary pf-button--wipe" href="/contact">Get in touch</a></pf-button>
 */
export class PfButton extends PfEnhancer {
  static override properties = { sound: { type: String } };
  declare sound: string | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
  }

  #onClick = (event: Event): void => {
    const control = (event.target as Element | null)?.closest?.('button, a, [role="button"]');
    if (control?.matches(':disabled, [aria-disabled="true"]')) return;
    const name = this.sound || cssVar(this, '--audio-primary-button') || 'click';
    playSound(name, cssVar(this, '--audio-volume') || 1, cssVar(this, '--audio-enabled') === 'true');
  };
}
if (!customElements.get('pf-button')) customElements.define('pf-button', PfButton);
