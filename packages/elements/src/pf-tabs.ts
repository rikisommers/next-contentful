import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { playThemeSound } from './sound';
import { nextIndex } from './keys';
import { cssEasing, duration, easing } from './motion';

export type TabsLayout = 'horizontal' | 'vertical';
export type TabsSize = 'sm' | 'md' | 'lg';
export type TabsVariant = 'segmented' | 'line';

/** A tab given as data (`tabs`): its id, its text, and whether it can be selected. */
export interface TabItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/** One tab in the list, from a panel or from `tabs`. */
interface TabEntry extends TabItem {
  panel?: PfTabPanel;
}

/**
 * @category Navigation
 * @description One tab's content. Its `label` names the tab the parent
 * `<pf-tabs>` renders; `value` identifies it (defaults to its position). Shown only while its tab is
 * selected. `activated` is set the first time it is shown, so a page can defer heavy content: it is
 * set before `<pf-tabs>` fires `pf-change`, and `pf-activate` fires with it.
 * @slot - The panel's content.
 * @prop value - The tab's id.
 * @prop label - The tab's text.
 * @prop disabled - The tab can't be selected.
 * @prop active - Selected; set by `<pf-tabs>`. Reflected. Put it on the initial panel so the page
 *   shows the right one before the script loads.
 * @prop activated - Has been shown at least once. Reflected. The panel that starts selected has it
 *   from the start.
 * @event pf-activate - The first time a selection shows this panel; `detail.value`. Bubbles. Not
 *   fired for the panel that starts selected (it is `activated` already).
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

  /**
   * Marks it shown by a selection, now (before the parent's `pf-change`), and fires `pf-activate`
   * the first time. Called by `<pf-tabs>`.
   */
  markActivated(value: string): void {
    if (this.activated) return;
    this.activated = true;
    this.dispatchEvent(new CustomEvent('pf-activate', { detail: { value }, bubbles: true }));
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
 * @description Tabs: renders a tab list from its `<pf-tab-panel>` children (or from
 * `tabs`) and shows the selected panel. Arrow keys, Home and End move between tabs and select them
 * (automatic activation, one Tab stop, wrapping, disabled tabs skipped); Enter and Space select
 * too. Selecting plays the theme's secondary button sound. Fires `pf-change` when the user selects
 * a tab.
 * @slot - `<pf-tab-panel>`s.
 * @slot nav-content - Content after the tabs, in the tab row.
 * @slot tab-<value> - Content after a tab's label, inside the tab (a count, a badge, an icon; not
 *   controls). E.g. `<span slot="tab-inbox">3</span>`.
 * @prop label - The tab list's accessible name.
 * @prop value - The selected tab's `value`. Defaults to the panel marked `active`, else the first
 *   enabled tab. Set it to select a tab (doesn't fire `pf-change`); read it for the selected one.
 * @prop tabs - The tabs as data, `{ value, label, disabled? }[]`, instead of from the panels: the
 *   panels with those values are shown with them, and a tab needs no panel (e.g. tabs that filter
 *   one list).
 * @prop layout - `horizontal` (default) or `vertical` (tabs beside the panel).
 * @prop size - `sm` (default), `md` or `lg`.
 * @prop variant - `segmented` (default: joined buttons) or `line` (plain tabs over a rule, with an
 *   indicator that slides to the selected one).
 * @prop fill - Tabs share the full width.
 * @prop hide-nav - No tab list: the page drives `value` with controls of its own.
 * @event pf-change - The user selected a tab; `detail.value`. Bubbles.
 * @csspart nav, tablist, tab, indicator, panel
 */
export class PfTabs extends PfComponent {
  static override properties = {
    label: { type: String },
    value: { type: String, reflect: true },
    layout: { type: String, reflect: true },
    size: { type: String, reflect: true },
    fill: { type: Boolean, reflect: true },
    variant: { type: String, reflect: true },
    hideNav: { type: Boolean, attribute: 'hide-nav', reflect: true },
    tabs: { attribute: false },
    _panels: { state: true },
  };
  declare label: string | undefined;
  declare value: string | undefined;
  declare layout: TabsLayout;
  declare size: TabsSize;
  declare fill: boolean;
  declare variant: TabsVariant;
  declare hideNav: boolean;
  declare tabs: TabItem[] | undefined;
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
    :host([hide-nav]) .nav { display: none; }
    .tab ::slotted(*) { margin-inline-start: 0.375rem; }

    /* line: plain tabs over a rule, the selected one marked by an indicator that slides to it. */
    :host([variant='line']) .list { position: relative; gap: 0.25rem; border-bottom: 1px solid var(--surface3, rgb(0 0 0 / 0.15)); }
    :host([variant='line'][layout='vertical']) .list { border-bottom: 0; border-inline-end: 1px solid var(--surface3, rgb(0 0 0 / 0.15)); }
    :host([variant='line']) .tab,
    :host([variant='line']) .tab + .tab,
    :host([variant='line'][layout='vertical']) .tab + .tab {
      border: 0;
      border-radius: 0.375rem 0.375rem 0 0;
      background: transparent;
      color: var(--text-color, inherit);
    }
    :host([variant='line']) .tab[aria-selected='true'] { background: transparent; color: var(--text-color, inherit); font-weight: 600; }
    :host([variant='line']) .tab:hover:not(:disabled, [aria-selected='true']) { background: var(--surface2, rgb(0 0 0 / 0.05)); }
    .indicator { display: none; }
    :host([variant='line']) .indicator {
      display: block;
      position: absolute;
      inset-block-end: -1px;
      inset-inline-start: 0;
      height: 2px;
      border-radius: 2px;
      background: var(--accent-pri, currentColor);
      pointer-events: none;
      opacity: 0;
      transition: translate var(--pf-tabs-indicator-duration, 150ms) ease-out, width var(--pf-tabs-indicator-duration, 150ms) ease-out;
    }
    :host([variant='line'][layout='vertical']) .indicator {
      inset-block: 0 auto;
      inset-inline: auto -1px;
      width: 2px;
      transition-property: translate, height;
    }
    @media (prefers-reduced-motion: reduce) {
      .indicator { transition: none; }
    }
    :host([variant='line']) .panel { border: 0; background: transparent; padding-inline: 0; }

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
    this.variant = 'segmented';
    this.hideNav = false;
    this._panels = [];
  }

  #resize: ResizeObserver | null = null;
  /** Panels seen so far, and those the page marked `active` when they arrived (its initial choice). */
  #seen = new WeakSet<PfTabPanel>();
  #marked = new WeakSet<PfTabPanel>();

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pf-tab-panel-change', this.#sync);
    this.#sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pf-tab-panel-change', this.#sync);
    this.#resize?.disconnect();
    this.#resize = null;
  }

  #sync = (): void => {
    this._panels = [...this.children].filter((el): el is PfTabPanel => el instanceof PfTabPanel);
    for (const panel of this._panels) {
      if (this.#seen.has(panel)) continue;
      this.#seen.add(panel);
      if (panel.active || panel.hasAttribute('active')) this.#marked.add(panel);
    }
    this.#applyActive();
  };

  #valueOf(panel: PfTabPanel): string {
    return panel.value ?? String(this._panels.indexOf(panel));
  }

  /** The tabs: from `tabs` when given (each with its panel, if any), else one per panel. */
  #entries(): TabEntry[] {
    if (this.tabs?.length) {
      return this.tabs.map((tab) => ({
        ...tab,
        panel: this._panels.find((p) => this.#valueOf(p) === tab.value),
      }));
    }
    return this._panels.map((panel) => ({
      value: this.#valueOf(panel),
      label: panel.label ?? this.#valueOf(panel),
      disabled: panel.disabled,
      panel,
    }));
  }

  /**
   * The selected tab: `value`, else the one whose panel the page marked `active`, else the first
   * enabled. (Only the page's marks count, not the ones this element set, so a later `tabs` starts
   * on its own first tab.)
   */
  #selected(): TabEntry | undefined {
    const entries = this.#entries();
    return (
      entries.find((e) => this.value !== undefined && e.value === this.value) ??
      entries.find((e) => e.panel && this.#marked.has(e.panel) && !e.disabled) ??
      entries.find((e) => !e.disabled)
    );
  }

  /** Shows the selected tab's panel and hides the rest; `activate` marks it shown by a selection. */
  #applyActive(activate = false): void {
    const selected = this.#selected();
    for (const panel of this._panels) panel.active = panel === selected?.panel;
    if (activate && selected?.panel) selected.panel.markActivated(selected.value);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // A value set after the first render is a selection: the panel it shows counts as activated.
    if (changed.has('value')) this.#applyActive(this.hasUpdated);
    else if (changed.has('tabs')) this.#applyActive();
  }

  protected override updated(): void {
    this.#placeIndicator();
  }

  #select(entry: TabEntry, focus: boolean): void {
    if (entry.disabled) return;
    if (focus) this.updateComplete.then(() => this.#tab(entry.value)?.focus());
    if (entry.value === this.#selected()?.value) return;
    this.value = entry.value;
    // Show and mark the panel now, so `activated` is set before pf-change is heard.
    this.#applyActive(true);
    this.updateComplete.then(() => this.#enter());
    playThemeSound(this, '--audio-secondary-button');
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { value: entry.value }, bubbles: true }));
  }

  #tab(value: string): HTMLButtonElement | null | undefined {
    const index = this.#entries().findIndex((e) => e.value === value);
    return this.renderRoot?.querySelector<HTMLButtonElement>(`#tab-${index}`);
  }

  /** Moves the line variant's indicator to the selected tab, and keeps it there as tabs resize. */
  #placeIndicator(): void {
    const indicator = this.renderRoot?.querySelector<HTMLElement>('.indicator');
    if (!indicator || this.variant !== 'line') {
      this.#resize?.disconnect();
      return;
    }
    const selected = this.#selected();
    const tab = selected ? this.#tab(selected.value) : null;
    if (!tab) {
      indicator.style.opacity = '0';
      return;
    }
    if (this.layout === 'vertical') {
      indicator.style.translate = `0 ${tab.offsetTop}px`;
      indicator.style.height = `${tab.offsetHeight}px`;
      indicator.style.width = '';
    } else {
      indicator.style.translate = `${tab.offsetLeft}px 0`;
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.height = '';
    }
    indicator.style.opacity = '1';
    if (typeof ResizeObserver === 'function') {
      this.#resize ??= new ResizeObserver(() => this.#placeIndicator());
      this.#resize.disconnect();
      for (const el of this.renderRoot.querySelectorAll('.list, .tab')) this.#resize.observe(el);
    }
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
    const enabled = this.#entries().filter((e) => !e.disabled);
    const current = enabled.findIndex((e) => e.value === this.#selected()?.value);
    const next = nextIndex(event.key, current, enabled.length);
    if (next === null) return;
    event.preventDefault();
    this.#select(enabled[next], true);
  };

  protected override render() {
    const entries = this.#entries();
    const selected = this.#selected();
    const selectedIndex = entries.findIndex((e) => e.value === selected?.value);
    const panelShown = !!selected?.panel;
    return html`
      <div class="nav" part="nav">
        <div class="list" part="tablist" role="tablist" aria-label=${this.label ?? nothing}
          aria-orientation=${this.layout === 'vertical' ? 'vertical' : nothing} @keydown=${this.#onKey}>
          ${entries.map((entry, i) => {
            const on = entry.value === selected?.value;
            return html`<button class="tab" part="tab" type="button" role="tab" id="tab-${i}"
              aria-selected=${on ? 'true' : 'false'} aria-controls=${entry.panel ? 'panel' : nothing} tabindex=${on ? 0 : -1}
              ?disabled=${!!entry.disabled} @click=${() => this.#select(entry, false)}>${entry.label}<slot name="tab-${entry.value}"></slot></button>`;
          })}
          <span class="indicator" part="indicator" aria-hidden="true"></span>
        </div>
        <slot name="nav-content"></slot>
      </div>
      <div class="panel" part="panel" id="panel" role=${panelShown ? 'tabpanel' : nothing} tabindex=${panelShown ? 0 : nothing}
        aria-labelledby=${panelShown ? `tab-${selectedIndex}` : nothing} ?hidden=${!panelShown}>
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
