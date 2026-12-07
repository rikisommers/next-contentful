import { PfEnhancer } from './base';
import { playThemeSound } from './sound';
import { nextIndex } from './keys';

/**
 * @category Form
 * @description Enhances a server-rendered tab list: arrow keys, Home and End move between tabs
 * and select them, and selecting plays the theme's secondary button sound. The tabs are buttons,
 * so they work by click and Tab before any JavaScript.
 * @slot - A `[role=tablist]` of `button[role=tab]`, and optionally the `[role=tabpanel]`.
 * @example
 * <pf-tabs>
 *   <div role="tablist" class="pf-tabs__list" aria-label="Breakpoint">
 *     <button role="tab" class="pf-tabs__tab" aria-selected="true" tabindex="0">Small</button>
 *     <button role="tab" class="pf-tabs__tab" aria-selected="false" tabindex="-1">Large</button>
 *   </div>
 * </pf-tabs>
 */
export class PfTabs extends PfEnhancer {
  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('click', this.#onClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('click', this.#onClick);
  }

  #tabs(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('[role="tab"]')].filter((t) => !t.matches(':disabled'));
  }

  #onKey = (event: KeyboardEvent): void => {
    const tabs = this.#tabs();
    const current = (event.target as Element).closest?.('[role="tab"]');
    const next = nextIndex(event.key, tabs.indexOf(current as HTMLElement), tabs.length);
    if (next === null) return;
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  };

  #onClick = (event: Event): void => {
    if ((event.target as Element).closest?.('[role="tab"]')) playThemeSound(this, '--audio-secondary-button');
  };
}
if (!customElements.get('pf-tabs')) customElements.define('pf-tabs', PfTabs);
