import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel, safeMatches, type Side } from './place';

const GAP = 4;
/** How long typed letters keep adding to one typeahead search. */
const TYPEAHEAD_MS = 500;

/**
 * @category Navigation
 * @description One action in a `<pf-menu>`: plain light DOM (no shadow root), so its text is in
 * the server HTML. It takes `role="menuitem"` and joins the menu's focus order; the menu styles it.
 * @prop value - What `pf-select` reports for it (defaults to its text).
 * @prop disabled - Shown but can't be chosen or focused.
 */
export class PfMenuItem extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['disabled'];
  }

  get value(): string {
    return this.getAttribute('value') ?? this.textContent?.trim() ?? '';
  }
  set value(value: string) {
    this.setAttribute('value', value);
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(disabled: boolean) {
    this.toggleAttribute('disabled', disabled);
  }

  connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'menuitem');
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.#syncDisabled();
  }

  attributeChangedCallback(): void {
    this.#syncDisabled();
  }

  #syncDisabled(): void {
    if (this.disabled) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');
  }
}

/**
 * @category Navigation
 * @description A menu button: a button that opens a list of actions, self-contained. The
 * button and the `role="menu"` popover are in shadow DOM; the trigger's content and the
 * `<pf-menu-item>`s are the page's, in slots (so they're in the server HTML). The popover sits in the
 * top layer, beside the button (CSS anchor positioning, placed by the element where that's missing),
 * and a click outside closes it.
 *
 * Keyboard, as the ARIA menu button pattern: Enter, Space or Down on the button open it on the first
 * item, Up on the last; in the menu, Up and Down move (and wrap), Home and End jump, typing letters
 * moves to the next item starting with them, Enter or Space choose, Esc closes and returns to the
 * button, Tab closes and moves on. Disabled items are skipped.
 * @slot trigger - The button's content (text, or an icon with `label` naming the button).
 * @slot - `<pf-menu-item>`s, and `<hr>` between groups.
 * @prop label - Names the menu, and the button when its content has no text.
 * @prop placement - `bottom` (default), `top`, `right` or `left`; flips when there is no room.
 * @prop open - Whether it is open. Reflected; set it to open or close it.
 * @event pf-select - An item was chosen; `detail` is `{ value, item }`. Bubbles and is cancelable:
 *   cancel it to keep the menu open.
 * @event pf-toggle - It opened or closed; `detail.open`. Doesn't bubble.
 * @csspart trigger, menu
 */
export class PfMenu extends PfComponent {
  static override properties = {
    label: { type: String },
    placement: { type: String, reflect: true },
    open: { type: Boolean, reflect: true },
    _iconOnly: { state: true },
  };
  declare label: string | undefined;
  declare placement: Side;
  declare open: boolean;
  declare _iconOnly: boolean;

  static override styles = css`
    :host { display: inline-block; }
    .trigger {
      anchor-name: --pf-menu-trigger;
      align-items: center;
      background: var(--pf-menu-trigger-bg, transparent);
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      padding: 0.375rem 0.75rem;
    }
    .trigger:hover { background: color-mix(in srgb, var(--text-color, currentColor) 8%, transparent); }
    .trigger:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 2px; }
    .menu {
      position-anchor: --pf-menu-trigger;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block, flip-inline;
      inset: auto;
      margin: ${GAP}px 0;
      min-width: max(10rem, anchor-size(width));
      max-height: min(20rem, calc(100vh - 2rem));
      overflow-y: auto;
      padding: 0.25rem;
      border: 1px solid color-mix(in srgb, var(--text-color, #111) 15%, transparent);
      border-radius: 0.5rem;
      background: var(--surface1, #fff);
      color: var(--text-color, #111);
      box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.15);
      font: inherit;
      font-size: 0.875rem;
      opacity: 0;
      translate: 0 -0.25rem;
      transition:
        opacity var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out),
        translate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out),
        overlay var(--duration-fast, 0.2s) allow-discrete,
        display var(--duration-fast, 0.2s) allow-discrete;
    }
    .menu:popover-open { opacity: 1; translate: 0 0; }
    @starting-style {
      .menu:popover-open { opacity: 0; translate: 0 -0.25rem; }
    }
    :host([placement='top']) .menu { position-area: block-start span-inline-end; }
    :host([placement='right']) .menu { position-area: inline-end span-block-end; margin: 0 ${GAP}px; }
    :host([placement='left']) .menu { position-area: inline-start span-block-end; margin: 0 ${GAP}px; }
    /*
     * The items are the page's (light DOM), and page CSS beats ::slotted(), so a reset such as
     * Tailwind's preflight would strip their padding: the box properties are important here.
     */
    ::slotted(pf-menu-item) {
      align-items: center;
      border-radius: 0.25rem;
      cursor: pointer;
      display: flex !important;
      gap: 0.5rem;
      margin: 0 !important;
      outline: none;
      padding: var(--pf-menu-item-padding, 0.5rem 0.75rem) !important;
      user-select: none;
    }
    ::slotted(pf-menu-item:hover),
    ::slotted(pf-menu-item:focus) {
      background: color-mix(in srgb, var(--accent-pri, currentColor) 15%, transparent);
    }
    ::slotted(pf-menu-item:focus-visible) {
      outline: 2px solid var(--accent-pri, currentColor);
      outline-offset: -2px;
    }
    ::slotted(pf-menu-item[disabled]) {
      cursor: not-allowed;
      opacity: 0.5;
    }
    ::slotted(pf-menu-item[disabled]:hover) { background: none; }
    ::slotted(hr) {
      border: 0 !important;
      border-top: 1px solid color-mix(in srgb, var(--text-color, currentColor) 12%, transparent) !important;
      height: 0 !important;
      margin: 0.25rem 0 !important;
    }
    @media (prefers-reduced-motion: reduce) {
      .menu { transition: none; }
    }
  `;

  #typed = '';
  #typedTimer: ReturnType<typeof setTimeout> | null = null;
  /** Which item to focus once the menu opens: the first, the last, or none (opened by the page). */
  #focusOnOpen: 'first' | 'last' | null = null;

  constructor() {
    super();
    this.placement = 'bottom';
    this.open = false;
    this._iconOnly = false;
    // On the host, not the shadow menu: the items are light DOM, so their events always reach it.
    this.addEventListener('click', this.#onMenuClick);
    this.addEventListener('keydown', this.#onMenuKeydown);
  }

  protected override firstUpdated(): void {
    this.#onSlotChange();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#unfollow();
    if (this.#typedTimer) clearTimeout(this.#typedTimer);
  }

  get #menu(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.menu');
  }

  get #trigger(): HTMLButtonElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.trigger');
  }

  /** The items that can take focus, in order. */
  get items(): PfMenuItem[] {
    return [...this.querySelectorAll<PfMenuItem>(':scope > pf-menu-item')].filter((item) => !item.hasAttribute('disabled'));
  }

  #isOpen(): boolean {
    const menu = this.#menu;
    return !!menu && safeMatches(menu, ':popover-open');
  }

  show(focus: 'first' | 'last' | null = 'first'): void {
    this.#focusOnOpen = focus;
    if (this.#isOpen()) this.#focusItem(focus);
    else this.open = true;
  }

  hide({ focusTrigger = true } = {}): void {
    if (focusTrigger && this.#hasFocus()) this.#trigger?.focus();
    this.open = false;
  }

  /** `open` set by the page or by show/hide: open or close the native popover to match. */
  protected override updated(): void {
    if (this.open === this.#isOpen()) return;
    const menu = this.#menu;
    if (!menu) return;
    if (this.open) menu.showPopover?.();
    else menu.hidePopover?.();
  }

  #hasFocus(): boolean {
    const active = document.activeElement;
    return !!active && this.contains(active) && active !== this;
  }

  #focusItem(which: 'first' | 'last' | null | number): void {
    const items = this.items;
    if (which === null || !items.length) return;
    const index = which === 'first' ? 0 : which === 'last' ? items.length - 1 : which;
    items[index]?.focus();
  }

  #onSlotChange = (): void => {
    // The trigger slot: no text means an icon, so `label` names the button.
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const text = (slot?.assignedNodes({ flatten: true }) ?? []).map((n) => n.textContent ?? '').join('').trim();
    this._iconOnly = text === '';
  };

  #onTriggerClick = (): void => {
    if (this.#isOpen()) this.hide();
    else this.show('first');
  };

  #onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  };

  #onToggle = (event: Event): void => {
    const open = (event as ToggleEvent).newState === 'open';
    if (open) {
      this.#focusItem(this.#focusOnOpen);
      this.#focusOnOpen = null;
    } else if (this.#hasFocus()) {
      // Closed by a click outside or by Esc while an item had focus: back to the button.
      this.#trigger?.focus();
    }
    if (open !== this.open) this.open = open;
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open } }));
    if (hasAnchorPositioning()) return;
    if (open) {
      this.#place();
      addEventListener('scroll', this.#place, { passive: true, capture: true });
      addEventListener('resize', this.#place, { passive: true });
    } else {
      this.#unfollow();
    }
  };

  #unfollow(): void {
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  #place = (): void => {
    const trigger = this.#trigger;
    const menu = this.#menu;
    if (trigger && menu) placePanel(trigger, menu, this.placement, 'start', GAP);
  };

  #itemFrom(event: Event): PfMenuItem | null {
    for (const node of event.composedPath()) {
      if (node instanceof PfMenuItem) return node;
      if (node === this) break;
    }
    return null;
  }

  #choose(item: PfMenuItem): void {
    if (item.hasAttribute('disabled')) return;
    const chosen = new CustomEvent('pf-select', { detail: { value: item.value, item }, bubbles: true, cancelable: true });
    if (this.dispatchEvent(chosen)) this.hide();
  }

  #onMenuClick = (event: MouseEvent): void => {
    const item = this.#itemFrom(event);
    if (item) this.#choose(item);
  };

  #onMenuKeydown = (event: KeyboardEvent): void => {
    if (!this.#itemFrom(event)) return; // keys on the button are the button's
    const items = this.items;
    const current = items.indexOf(document.activeElement as PfMenuItem);
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const from = current < 0 ? (step > 0 ? -1 : items.length) : current;
        this.#focusItem((from + step + items.length) % items.length);
        return;
      }
      case 'Home':
      case 'End':
        event.preventDefault();
        this.#focusItem(event.key === 'Home' ? 'first' : 'last');
        return;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const item = this.#itemFrom(event);
        if (item) this.#choose(item);
        return;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation(); // a menu inside a dialog closes, not the dialog
        this.hide();
        return;
      case 'Tab':
        this.hide({ focusTrigger: false });
        return;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) this.#typeahead(event.key, items, current);
    }
  };

  /** Move to the next item whose text starts with what was typed in the last half second. */
  #typeahead(key: string, items: PfMenuItem[], current: number): void {
    if (this.#typedTimer) clearTimeout(this.#typedTimer);
    this.#typedTimer = setTimeout(() => (this.#typed = ''), TYPEAHEAD_MS);
    this.#typed += key.toLowerCase();
    // A repeated single letter cycles through the items starting with it.
    const cycling = this.#typed.length > 1 && [...this.#typed].every((c) => c === this.#typed[0]);
    const search = cycling ? this.#typed[0] : this.#typed;
    const start = this.#typed.length === 1 || cycling ? current + 1 : Math.max(current, 0);
    for (let i = 0; i < items.length; i++) {
      const item = items[(start + i) % items.length];
      if ((item.textContent ?? '').trim().toLowerCase().startsWith(search)) {
        item.focus();
        return;
      }
    }
  }

  protected override render() {
    return html`
      <button class="trigger" part="trigger" id="trigger" type="button" aria-haspopup="menu" aria-controls="menu"
        aria-expanded=${this.open ? 'true' : 'false'} aria-label=${this._iconOnly && this.label ? this.label : nothing}
        @click=${this.#onTriggerClick} @keydown=${this.#onTriggerKeydown}><slot name="trigger" @slotchange=${this.#onSlotChange}></slot></button>
      <div class="menu" part="menu" id="menu" role="menu" popover="auto" aria-label=${this.label ?? nothing}
        aria-labelledby=${this.label ? nothing : 'trigger'}
        @toggle=${this.#onToggle}><slot></slot></div>
    `;
  }
}

if (!customElements.get('pf-menu-item')) customElements.define('pf-menu-item', PfMenuItem);
if (!customElements.get('pf-menu')) customElements.define('pf-menu', PfMenu);

declare global {
  interface HTMLElementTagNameMap {
    'pf-menu': PfMenu;
    'pf-menu-item': PfMenuItem;
  }
}
