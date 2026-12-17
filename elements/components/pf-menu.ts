import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel, safeMatches, type Align, type Side } from './place';
import { groupCorners, groupCornersReset } from './group-corners';

const GAP = 4;
/** How long typed letters keep adding to one typeahead search. */
const TYPEAHEAD_MS = 500;
/** How long the pointer may be away before a hover menu closes (time to cross a gap). */
const HOVER_CLOSE_MS = 200;

/** How the menu presents itself: actions (`menu`), a choice (`listbox`) or any content (`presentation`). */
export type MenuRole = 'menu' | 'listbox' | 'presentation';
/** What opens it: a click (and the keyboard) on the trigger, or the pointer resting on it as well. */
export type MenuTrigger = 'click' | 'hover';

/**
 * @category Navigation
 * @description One item in a `<pf-menu>`. Its text is the page's (in the server HTML); `label`
 * gives it text from an attribute instead. It renders an icon slot, the label and its content, and an
 * actions slot at the far end. It takes the menu's item role (`menuitem`, or `option` in a
 * `menu-role="listbox"` menu) and joins the menu's focus order.
 * @slot - Content after the label (text, badges).
 * @slot icon - An icon before the label.
 * @slot actions - Content at the far end (a shortcut, a badge, a count).
 * @prop value - What `pf-select` reports for it (default: its label or text).
 * @prop label - Text for the item, from an attribute.
 * @prop disabled - Shown but can't be chosen or focused.
 * @prop active - Marks the current item (the chosen one in a listbox menu): `aria-selected` or
 *   `aria-current`, and a highlight.
 * @csspart icon, label, actions
 */
export class PfMenuItem extends PfComponent {
  static override properties = {
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
  };
  declare label: string | undefined;
  declare disabled: boolean;
  declare active: boolean;

  static override styles = css`
    :host { align-items: center; display: flex; gap: 0.5rem; text-align: start; }
    .label { flex: 1 1 auto; min-width: 0; }
    ::slotted([slot='icon']) { display: inline-flex; flex: none; }
    ::slotted([slot='actions']) { color: var(--token-text-muted, var(--subtext-color, inherit)); flex: none; font-size: 0.75rem; margin-left: auto; }
  `;

  constructor() {
    super();
    this.disabled = false;
    this.active = false;
  }

  get value(): string {
    return this.getAttribute('value') ?? this.text;
  }
  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** What the item says: its label, then its text. */
  get text(): string {
    // Not the icon or the actions (a shortcut isn't part of the name).
    const own = [...this.childNodes]
      .filter((node) => !(node instanceof Element && node.hasAttribute('slot')))
      .map((node) => node.textContent ?? '')
      .join('');
    return `${this.label ?? ''} ${own}`.replace(/\s+/g, ' ').trim();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'menuitem');
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.setAttribute('data-name', 'menu-item');
  }

  protected override updated(): void {
    this.toggleAttribute('aria-disabled', this.disabled);
    if (this.disabled) this.setAttribute('aria-disabled', 'true');
    const role = this.getAttribute('role');
    if (role === 'option') {
      this.setAttribute('aria-selected', String(this.active));
      this.removeAttribute('aria-current');
    } else {
      this.removeAttribute('aria-selected');
      if (this.active) this.setAttribute('aria-current', 'true');
      else this.removeAttribute('aria-current');
    }
    this.dataset.state = this.disabled ? 'disabled' : this.active ? 'active' : 'idle';
  }

  protected override render() {
    return html`<slot name="icon" part="icon"></slot><span class="label" part="label">${this.label ?? nothing}<slot></slot></span><slot name="actions" part="actions"></slot>`;
  }
}

/**
 * @category Navigation
 * @description A menu button: a button that opens a list of actions, self-contained. The
 * button and the popover are in shadow DOM; the trigger's content and the `<pf-menu-item>`s are the
 * page's, in slots (so they're in the server HTML). The popover sits in the top layer beside the
 * button (CSS anchor positioning, placed by the element where that's missing, flipped when there's
 * no room), and a click outside closes it. Or the trigger is elsewhere on the page (`trigger-id`).
 *
 * Keyboard, as the ARIA menu button pattern: Enter, Space or Down on the button open it on the first
 * item, Up on the last; in the menu, Up and Down move (and wrap), Home and End jump, typing letters
 * moves to the next item starting with them, Enter or Space choose, Esc closes and returns to the
 * button, Tab closes and moves on. Disabled items are skipped.
 * @slot trigger - The button's content (text, or an icon with `label` naming the button).
 * @slot - `<pf-menu-item>`s, and `<hr>` between groups (or any content with `menu-role="presentation"`).
 * @prop label - Names the menu, and the button when its content has no text.
 * @prop placement - `bottom` (default), `top`, `right` or `left`; flips when there is no room.
 * @prop align - `start` (default) or `end`: which edge of the button the menu lines up with.
 * @prop offset-x, offset-y - Moves the menu by this many pixels across and away from the button.
 * @prop width - The menu's CSS width (default: its content's, at least the button's).
 * @prop max-height - The most CSS height the menu takes (less when the viewport is shorter); it scrolls beyond.
 * @prop trigger - `click` (default) or `hover`: also open while the pointer rests on the button.
 * @prop trigger-id - Use the page's own trigger instead: every element with a matching `data-menu`
 *   opens and closes it (the element's own button is not rendered).
 * @prop menu-role - `menu` (default; items are `menuitem`s), `listbox` (items are `option`s, the
 *   `active` one selected; for a choice) or `presentation` (any content, such as a form).
 * @prop keep-open - Stays open when an item is chosen (for choosing several).
 * @prop persistent - Stays open while the person uses the rest of the page: clicks outside, focus
 *   leaving and choosing items don't close it, and opening it doesn't move focus. Only the trigger,
 *   Esc (from the trigger or the menu) and `hide()` close it.
 * @prop disabled - The button can't open it.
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
    align: { type: String, reflect: true },
    offsetX: { type: Number, attribute: 'offset-x' },
    offsetY: { type: Number, attribute: 'offset-y' },
    width: { type: String },
    maxHeight: { type: String, attribute: 'max-height' },
    trigger: { type: String, reflect: true },
    triggerId: { type: String, attribute: 'trigger-id', reflect: true },
    menuRole: { type: String, attribute: 'menu-role', reflect: true },
    keepOpen: { type: Boolean, attribute: 'keep-open', reflect: true },
    persistent: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    _iconOnly: { state: true },
  };
  declare label: string | undefined;
  declare placement: Side;
  declare align: Align;
  declare offsetX: number;
  declare offsetY: number;
  declare width: string | undefined;
  declare maxHeight: string | undefined;
  declare trigger: MenuTrigger;
  declare triggerId: string | undefined;
  declare menuRole: MenuRole;
  declare keepOpen: boolean;
  declare persistent: boolean;
  declare disabled: boolean;
  declare open: boolean;
  declare _iconOnly: boolean;

  static override styles = [css`
    :host { display: inline-block; }
    :host([trigger-id]) { display: contents; }
    :host([trigger-id]) .trigger { display: none; }
    .trigger {
      anchor-name: --pf-menu-trigger;
      align-items: center;
      background: var(--pf-menu-trigger-bg, transparent);
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent);
      ${groupCorners('0.375rem')}
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      padding: 0.375rem 0.75rem;
    }
    .trigger:hover:not(:disabled) { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 8%, transparent); }
    .trigger:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    .trigger:disabled { cursor: not-allowed; opacity: 0.5; }
    .menu {
      --_ox: 0px;
      --_oy: 0px;
      position-anchor: --pf-menu-trigger;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block, flip-inline;
      inset: auto;
      margin: calc(${GAP}px + var(--_oy)) 0 calc(${GAP}px + var(--_oy)) var(--_ox);
      box-sizing: border-box;
      width: var(--_width, auto);
      min-width: var(--_min-width, max(10rem, anchor-size(width)));
      max-height: min(var(--_max-height, 20rem), calc(100vh - 2rem));
      overflow-y: auto;
      padding: 0.25rem;
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 15%, transparent);
      border-radius: var(--token-menu-radius, 0.5rem);
      background: var(--token-menu-background, var(--surface1, #fff));
      color: var(--token-text-foreground, var(--text-color, #111));
      box-shadow: var(--token-shadow-lg, 0 0.5rem 1.5rem rgb(0 0 0 / 0.15));
      font: inherit;
      font-size: 0.875rem;
      text-align: start;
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
    :host([align='end']) .menu { position-area: block-end span-inline-start; margin-inline: 0 var(--_ox); }
    :host([placement='top']) .menu { position-area: block-start span-inline-end; }
    :host([placement='top'][align='end']) .menu { position-area: block-start span-inline-start; }
    :host([placement='right']) .menu { position-area: inline-end span-block-end; margin: var(--_oy) 0 0 calc(${GAP}px + var(--_ox)); }
    :host([placement='left']) .menu { position-area: inline-start span-block-end; margin: var(--_oy) calc(${GAP}px + var(--_ox)) 0 0; }
    :host([placement='right'][align='end']) .menu { position-area: inline-end span-block-start; }
    :host([placement='left'][align='end']) .menu { position-area: inline-start span-block-start; }
    /* A trigger on the page: placed by the element. */
    :host([trigger-id]) .menu { position-anchor: none; position-area: none; }
    /*
     * The items are the page's (light DOM), and page CSS beats ::slotted(), so a reset such as
     * Tailwind's preflight would strip their padding: the box properties are important here.
     */
    ::slotted(pf-menu-item) {
      align-items: center;
      border-radius: var(--token-menu-item-radius, 0.25rem);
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
      background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 15%, transparent);
    }
    ::slotted(pf-menu-item[active]) {
      background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 22%, transparent);
      font-weight: 600;
    }
    ::slotted(pf-menu-item:focus-visible) {
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: -2px;
    }
    ::slotted(pf-menu-item[disabled]) {
      cursor: not-allowed;
      opacity: 0.5;
    }
    ::slotted(pf-menu-item[disabled]:hover) { background: none; }
    ::slotted(hr) {
      border: 0 !important;
      border-top: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent) !important;
      height: 0 !important;
      margin: 0.25rem 0 !important;
    }
    @media (prefers-reduced-motion: reduce) {
      .menu { transition: none; }
    }
  `, groupCornersReset];

  #typed = '';
  #typedTimer: ReturnType<typeof setTimeout> | null = null;
  #hoverTimer: ReturnType<typeof setTimeout> | null = null;
  /** Which item to focus once the menu opens: the first, the last, or none (opened by the page). */
  #focusOnOpen: 'first' | 'last' | null = null;
  /** The page's trigger that opened it last (`trigger-id`), for placing and returning focus. */
  #pageTrigger: HTMLElement | null = null;

  constructor() {
    super();
    this.placement = 'bottom';
    this.align = 'start';
    this.offsetX = 0;
    this.offsetY = 0;
    this.trigger = 'click';
    this.menuRole = 'menu';
    this.keepOpen = false;
    this.persistent = false;
    this.disabled = false;
    this.open = false;
    this._iconOnly = false;
    // On the host, not the shadow menu: the items are light DOM, so their events always reach it.
    this.addEventListener('click', this.#onMenuClick);
    this.addEventListener('keydown', this.#onMenuKeydown);
    this.addEventListener('mouseenter', this.#onPointerEnter);
    this.addEventListener('mouseleave', this.#onPointerLeave);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // The page's triggers, found when used (so ones added later work too).
    document.addEventListener('click', this.#onPageClick);
    document.addEventListener('keydown', this.#onPageKeydown);
    document.addEventListener('mouseover', this.#onPageHover);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('click', this.#onPageClick);
    document.removeEventListener('keydown', this.#onPageKeydown);
    document.removeEventListener('mouseover', this.#onPageHover);
    this.#unfollow();
    if (this.#typedTimer) clearTimeout(this.#typedTimer);
    if (this.#hoverTimer) clearTimeout(this.#hoverTimer);
  }

  protected override firstUpdated(): void {
    this.#onSlotChange();
  }

  get #menu(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.menu');
  }

  get #button(): HTMLButtonElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.trigger');
  }

  /** What opens it: the page's trigger that opened it (with `trigger-id`), else its own button. */
  get #opener(): HTMLElement | null | undefined {
    return this.triggerId ? (this.#pageTrigger ?? this.pageTriggers[0] ?? null) : this.#button;
  }

  /** The page's elements whose `data-menu` matches `trigger-id`. */
  get pageTriggers(): HTMLElement[] {
    if (!this.triggerId) return [];
    return [...document.querySelectorAll<HTMLElement>(`[data-menu="${CSS.escape(this.triggerId)}"]`)];
  }

  /** The items that can take focus, in order. */
  get items(): PfMenuItem[] {
    return [...this.querySelectorAll<PfMenuItem>(':scope > pf-menu-item')].filter((item) => !item.hasAttribute('disabled'));
  }

  #isOpen(): boolean {
    const menu = this.#menu;
    return !!menu && safeMatches(menu, ':popover-open');
  }

  /** Opens it; `focus` picks the item to focus (none when `persistent`). */
  show(focus: 'first' | 'last' | null = 'first'): void {
    if (this.disabled) return;
    this.#focusOnOpen = this.persistent ? null : focus;
    if (this.#isOpen()) this.#focusItem(this.#focusOnOpen);
    else this.open = true;
  }

  /** Closes it; focus inside goes back to the trigger. */
  hide({ focusTrigger = true } = {}): void {
    if (focusTrigger && this.#hasFocus()) this.#opener?.focus();
    this.open = false;
  }

  /** Opens it if closed, closes it if open. */
  toggle(): void {
    if (this.open) this.hide();
    else this.show('first');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('disabled') && this.disabled) this.open = false;
  }

  /** `open` set by the page or by show/hide: open or close the native popover to match. */
  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('menuRole')) this.#syncItemRoles();
    if (changed.has('open') || changed.has('triggerId')) {
      for (const el of this.pageTriggers) {
        el.setAttribute('aria-haspopup', this.menuRole === 'listbox' ? 'listbox' : this.menuRole === 'menu' ? 'menu' : 'dialog');
        el.setAttribute('aria-expanded', String(this.open));
      }
    }
    if (this.open === this.#isOpen()) return;
    const menu = this.#menu;
    if (!menu) return;
    if (this.open) menu.showPopover?.();
    else menu.hidePopover?.();
  }

  #syncItemRoles(): void {
    const role = this.menuRole === 'listbox' ? 'option' : this.menuRole === 'presentation' ? 'none' : 'menuitem';
    for (const item of this.querySelectorAll<PfMenuItem>(':scope > pf-menu-item')) {
      item.setAttribute('role', role);
      item.requestUpdate();
    }
  }

  #hasFocus(): boolean {
    const active = document.activeElement;
    return !!active && this.contains(active) && active !== this;
  }

  #focusItem(which: 'first' | 'last' | null | number): void {
    const items = this.items;
    if (which === null || !items.length) return;
    const index = which === 'first' ? Math.max(0, items.findIndex((i) => i.active)) : which === 'last' ? items.length - 1 : which;
    items[index]?.focus();
  }

  #onSlotChange = (): void => {
    // The trigger slot: no text means an icon, so `label` names the button.
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const text = (slot?.assignedNodes({ flatten: true }) ?? []).map((n) => n.textContent ?? '').join('').trim();
    this._iconOnly = text === '';
    this.#syncItemRoles();
  };

  #onTriggerClick = (): void => {
    if (this.#isOpen()) this.hide();
    else this.show('first');
  };

  #onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show(event.key === 'ArrowDown' ? 'first' : 'last');
    } else if (event.key === 'Escape' && this.open) {
      // A persistent menu (no light dismiss) still closes on Esc from its trigger.
      event.preventDefault();
      event.stopPropagation();
      this.hide();
    }
  };

  /** The page's trigger the event came from, if any (`trigger-id`). */
  #pageTriggerFrom(event: Event): HTMLElement | null {
    if (!this.triggerId) return null;
    const target = event.target as Element | null;
    return target?.closest?.<HTMLElement>(`[data-menu="${CSS.escape(this.triggerId)}"]`) ?? null;
  }

  #onPageClick = (event: MouseEvent): void => {
    const trigger = this.#pageTriggerFrom(event);
    if (!trigger || this.disabled) return;
    event.preventDefault();
    const fromOther = this.open && trigger !== this.#pageTrigger;
    this.#pageTrigger = trigger;
    if (fromOther) this.#place();
    else if (this.#isOpen()) this.hide();
    else this.show('first');
  };

  #onPageKeydown = (event: KeyboardEvent): void => {
    const trigger = this.#pageTriggerFrom(event);
    if (!trigger) return;
    this.#pageTrigger = trigger;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show(event.key === 'ArrowDown' ? 'first' : 'last');
    } else if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.hide();
    }
  };

  #onPageHover = (event: MouseEvent): void => {
    if (this.trigger !== 'hover') return;
    const trigger = this.#pageTriggerFrom(event);
    if (trigger) {
      this.#pageTrigger = trigger;
      this.#onPointerEnter();
    } else if (this.open && !this.contains(event.target as Node)) {
      this.#onPointerLeave();
    }
  };

  #onPointerEnter = (): void => {
    if (this.trigger !== 'hover' || this.disabled) return;
    if (this.#hoverTimer) clearTimeout(this.#hoverTimer);
    this.#hoverTimer = null;
    if (!this.open) this.show(null);
  };

  #onPointerLeave = (): void => {
    if (this.trigger !== 'hover' || this.persistent || this.#hoverTimer) return;
    this.#hoverTimer = setTimeout(() => {
      this.#hoverTimer = null;
      this.hide({ focusTrigger: this.#hasFocus() });
    }, HOVER_CLOSE_MS);
  };

  #onToggle = (event: Event): void => {
    const open = (event as ToggleEvent).newState === 'open';
    if (open) {
      this.#focusItem(this.#focusOnOpen);
      this.#focusOnOpen = null;
    } else if (this.#hasFocus()) {
      // Closed by a click outside or by Esc while an item had focus: back to the trigger.
      this.#opener?.focus();
    }
    if (open !== this.open) this.open = open;
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open } }));
    if (hasAnchorPositioning() && !this.triggerId) return;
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

  /** Places the menu by script (no anchor positioning, or a page trigger), with the offsets. */
  #place = (): void => {
    const trigger = this.#opener;
    const menu = this.#menu;
    if (!trigger || !menu) return;
    const across = this.placement === 'top' || this.placement === 'bottom';
    placePanel(trigger, menu, this.placement, this.align, GAP + (across ? this.offsetY : this.offsetX));
    const shift = (across ? this.offsetX : this.offsetY) * (this.align === 'end' ? -1 : 1);
    if (shift) {
      if (across) menu.style.left = `${parseFloat(menu.style.left) + shift}px`;
      else menu.style.top = `${parseFloat(menu.style.top) + shift}px`;
    }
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
    if (this.dispatchEvent(chosen) && !this.keepOpen && !this.persistent) this.hide();
  }

  #onMenuClick = (event: MouseEvent): void => {
    const item = this.#itemFrom(event);
    if (item) this.#choose(item);
  };

  #onMenuKeydown = (event: KeyboardEvent): void => {
    const inMenu = !!this.#itemFrom(event) || event.composedPath().includes(this.#menu as EventTarget);
    if (!inMenu) return; // keys on the button are the button's
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation(); // a menu inside a dialog closes, not the dialog
      this.hide();
      return;
    }
    if (!this.#itemFrom(event)) return; // keys in other content (presentation) are its own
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
        this.#focusItem(event.key === 'Home' ? 0 : 'last');
        return;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const item = this.#itemFrom(event);
        if (item) this.#choose(item);
        return;
      }
      case 'Tab':
        if (!this.persistent) this.hide({ focusTrigger: false });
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
      if (item.text.toLowerCase().startsWith(search)) {
        item.focus();
        return;
      }
    }
  }

  protected override render() {
    const role = this.menuRole === 'presentation' ? 'dialog' : this.menuRole;
    const style = [
      `--_ox:${this.offsetX || 0}px`,
      `--_oy:${this.offsetY || 0}px`,
      this.width ? `--_width:${this.width};--_min-width:0` : '',
      this.maxHeight ? `--_max-height:${this.maxHeight}` : '',
    ].filter(Boolean).join(';');
    return html`
      <button class="trigger" part="trigger" id="trigger" type="button" data-name="menu-trigger"
        aria-haspopup=${this.menuRole === 'listbox' ? 'listbox' : this.menuRole === 'menu' ? 'menu' : 'dialog'} aria-controls="menu"
        aria-expanded=${this.open ? 'true' : 'false'} aria-label=${this._iconOnly && this.label ? this.label : nothing}
        ?disabled=${this.disabled}
        @click=${this.#onTriggerClick} @keydown=${this.#onTriggerKeydown}><slot name="trigger" @slotchange=${this.#onSlotChange}></slot></button>
      <div class="menu" part="menu" id="menu" role=${role} data-name="menu-panel" style=${style}
        popover=${this.persistent ? 'manual' : 'auto'} aria-label=${this.label ?? nothing}
        aria-labelledby=${this.label || this.triggerId ? nothing : 'trigger'}
        data-state=${this.open ? 'open' : 'closed'}
        @toggle=${this.#onToggle}><slot @slotchange=${this.#onSlotChange}></slot></div>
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
