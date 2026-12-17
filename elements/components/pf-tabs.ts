import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { playThemeSound } from './sound';
import { nextIndex } from './keys';
import { cssEasing, duration, easing } from './motion';

export type TabsLayout = 'horizontal' | 'vertical';
export type TabsSize = 'sm' | 'md' | 'lg';

/**
 * @category Navigation
 * @description One tab's content. Its `label` names the tab the parent
 * `<pf-tabs>` renders; `value` identifies it (defaults to its position). Shown only while its tab is
 * selected. `activated` is set the first time it is shown, so a page can defer heavy content.
 * @slot - The panel's content.
 * @prop value - The tab's id.
 * @prop label - The tab's text.
 * @prop disabled - The tab can't be selected.
 * @prop active - Selected; set by `<pf-tabs>`. Reflected. Put it on the initial panel so the page
 *   shows the right one before the script loads.
 * @prop activated - Has been shown at least once. Reflected.
 */
export class PfTabPanel extends PfComponent {
  static override properties = {
    value: { type: String, reflect: true },
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
    activated: { type: Boolean, reflect: true },
  };
  declare value: string | undefined;
  declare label: string | undefined;
  declare disabled: boolean;
  declare active: boolean;
  declare activated: boolean;

  static override styles = css`
    :host { display: block; }
    :host(:not([active])) { display: none; }
  `;

  constructor() {
    super();
    this.disabled = false;
    this.active = false;
    this.activated = false;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('active') && this.active) this.activated = true;
  }

  protected override updated(changed: PropertyValues<this>): void {
    // Tell the parent its tab changed (label, value or disabled).
    if (changed.has('label') || changed.has('value') || changed.has('disabled')) {
      this.dispatchEvent(new Event('pf-tab-panel-change', { bubbles: true }));
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

/**
 * @category Navigation
 * @description Tabs: renders a tab list from its `<pf-tab-panel>` children and
 * shows the selected panel. Arrow keys, Home and End move between tabs and select them (automatic
 * activation, one Tab stop); selecting plays the theme's secondary button sound. Fires `pf-change`
 * when the user selects a tab.
 * @slot - `<pf-tab-panel>`s.
 * @slot nav-content - Content after the tabs, in the tab row.
 * @prop label - The tab list's accessible name.
 * @prop value - The selected panel's `value`. Defaults to the panel marked `active`, else the first.
 * @prop layout - `horizontal` (default) or `vertical` (tabs beside the panel).
 * @prop size - `sm` (default), `md` or `lg`.
 * @prop fill - Tabs share the full width.
 * @event pf-change - The user selected a tab; `detail.value`. Bubbles.
 * @csspart tablist, tab, panel
 */
export class PfTabs extends PfComponent {
  static override properties = {
    label: { type: String },
    value: { type: String, reflect: true },
    layout: { type: String, reflect: true },
    size: { type: String, reflect: true },
    fill: { type: Boolean, reflect: true },
    _panels: { state: true },
  };
  declare label: string | undefined;
  declare value: string | undefined;
  declare layout: TabsLayout;
  declare size: TabsSize;
  declare fill: boolean;
  declare _panels: PfTabPanel[];

  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--pf-tabs-gap, 0.75rem);
    }
    :host([layout='vertical']) { flex-direction: row; }
    .nav { display: flex; align-items: center; gap: 0.5rem; }
    :host([layout='vertical']) .nav { flex-direction: column; align-items: stretch; }
    .list { display: flex; }
    :host([layout='vertical']) .list { flex-direction: column; }
    :host([fill]) .nav, :host([fill]) .list { flex: 1 1 auto; }
    :host([fill]) .tab { flex: 1 1 0; }
    .tab {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0.25rem 0.5rem;
      border: 1px solid var(--token-border-muted, var(--surface3, rgb(0 0 0 / 0.15)));
      background: var(--token-surface-0, var(--surface2, transparent));
      color: var(--token-text-foreground, var(--text-color, inherit));
      font: inherit;
      font-size: 0.75rem;
      line-height: 1rem;
      white-space: nowrap;
      cursor: pointer;
    }
    :host([size='md']) .tab { padding: 0.5rem 0.75rem; font-size: 0.875rem; line-height: 1.25rem; }
    :host([size='lg']) .tab { padding: 0.75rem 1rem; font-size: 1rem; line-height: 1.5rem; }
    .tab + .tab { border-left: 0; }
    .tab:first-child { border-radius: 0.5rem 0 0 0.5rem; }
    .tab:last-child { border-radius: 0 0.5rem 0.5rem 0; }
    .tab:only-child { border-radius: 0.5rem; }
    :host([layout='vertical']) .tab + .tab { border-left: 1px solid var(--token-border-muted, var(--surface3, rgb(0 0 0 / 0.15))); border-top: 0; }
    :host([layout='vertical']) .tab:first-child { border-radius: 0.5rem 0.5rem 0 0; }
    :host([layout='vertical']) .tab:last-child { border-radius: 0 0 0.5rem 0.5rem; }
    :host([layout='vertical']) .tab:only-child { border-radius: 0.5rem; }
    .tab:hover:not(:disabled, [aria-selected='true']) { background: var(--token-border-muted, var(--surface3, rgb(0 0 0 / 0.08))); }
    .tab[aria-selected='true'] {
      border-color: var(--token-state-active-accent, var(--accent-pri, currentColor));
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      color: var(--token-color-brand-primary-foreground, var(--text-on-accent, var(--token-text-inv, var(--text-color-inv, var(--token-text-foreground, var(--text-color, Canvas))))));
    }
    .tab:disabled { opacity: 0.5; cursor: not-allowed; }
    .tab:focus-visible {
      position: relative;
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: 2px;
    }
    .panel {
      flex: 1 1 auto;
      min-width: 0;
      padding: var(--pf-tabs-panel-padding, 0.75rem);
      border: 1px solid var(--token-border-muted, var(--surface3, rgb(0 0 0 / 0.15)));
      border-radius: 0.5rem;
      background: var(--token-surface-0, var(--surface2, transparent));
    }
    .panel:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
  `;

  constructor() {
    super();
    this.layout = 'horizontal';
    this.size = 'sm';
    this.fill = false;
    this._panels = [];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pf-tab-panel-change', this.#sync);
    this.#sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pf-tab-panel-change', this.#sync);
  }

  #sync = (): void => {
    this._panels = [...this.children].filter((el): el is PfTabPanel => el instanceof PfTabPanel);
    this.#applyActive();
  };

  #valueOf(panel: PfTabPanel): string {
    return panel.value ?? String(this._panels.indexOf(panel));
  }

  /** The selected panel: `value`, else the one marked active, else the first enabled one. */
  #selected(): PfTabPanel | undefined {
    const panels = this._panels;
    return (
      panels.find((p) => this.value !== undefined && this.#valueOf(p) === this.value) ??
      panels.find((p) => p.active && !p.disabled) ??
      panels.find((p) => !p.disabled)
    );
  }

  #applyActive(): void {
    const selected = this.#selected();
    for (const panel of this._panels) panel.active = panel === selected;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('value')) this.#applyActive();
  }

  #select(panel: PfTabPanel, focus: boolean): void {
    if (panel.disabled) return;
    const value = this.#valueOf(panel);
    if (focus) this.updateComplete.then(() => this.#tab(panel)?.focus());
    if (value === this.#currentValue()) return;
    this.value = value;
    this.updateComplete.then(() => this.#enter());
    playThemeSound(this, '--audio-secondary-button');
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value }, bubbles: true }));
  }

  #currentValue(): string | undefined {
    const selected = this.#selected();
    return selected ? this.#valueOf(selected) : undefined;
  }

  #tab(panel: PfTabPanel): HTMLButtonElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLButtonElement>(`#tab-${this._panels.indexOf(panel)}`);
  }

  /** The new panel's entrance (the motion tokens' base duration), unless motion is reduced. */
  #enter(): void {
    const panel = this.renderRoot?.querySelector<HTMLElement>('.panel');
    if (!panel?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    panel.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], {
      duration: duration.base * 1000,
      easing: cssEasing(easing.outCubic),
    });
  }

  #onKey = (event: KeyboardEvent): void => {
    const enabled = this._panels.filter((p) => !p.disabled);
    const current = enabled.findIndex((p) => this.#valueOf(p) === this.#currentValue());
    const next = nextIndex(event.key, current, enabled.length);
    if (next === null) return;
    event.preventDefault();
    this.#select(enabled[next], true);
  };

  protected override render() {
    const selected = this.#selected();
    const current = selected ? this.#valueOf(selected) : undefined;
    return html`
      <div class="nav" part="nav">
        <div class="list" part="tablist" role="tablist" aria-label=${this.label ?? nothing}
          aria-orientation=${this.layout === 'vertical' ? 'vertical' : nothing} @keydown=${this.#onKey}>
          ${this._panels.map((panel, i) => {
            const value = this.#valueOf(panel);
            const on = value === current;
            return html`<button class="tab" part="tab" type="button" role="tab" id="tab-${i}"
              aria-selected=${on ? 'true' : 'false'} aria-controls="panel" tabindex=${on ? 0 : -1}
              ?disabled=${panel.disabled} @click=${() => this.#select(panel, false)}>${panel.label ?? value}</button>`;
          })}
        </div>
        <slot name="nav-content"></slot>
      </div>
      <div class="panel" part="panel" id="panel" role="tabpanel" tabindex="0"
        aria-labelledby=${selected ? `tab-${this._panels.indexOf(selected)}` : nothing}>
        <slot @slotchange=${this.#sync}></slot>
      </div>
    `;
  }
}

if (!customElements.get('pf-tab-panel')) customElements.define('pf-tab-panel', PfTabPanel);
if (!customElements.get('pf-tabs')) customElements.define('pf-tabs', PfTabs);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tabs': PfTabs;
    'pf-tab-panel': PfTabPanel;
  }
}
