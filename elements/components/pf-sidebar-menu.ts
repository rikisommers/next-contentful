import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

/**
 * The look of a sidebar row, shared by items and submenu summaries. On the icon rail (`rail`,
 * set by the sidebar on its top-level rows) the label is hidden visually but still named, the
 * badge becomes a dot, and a row without an icon shows its first letter.
 */
const row = css`
  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    box-sizing: border-box;
    width: 100%;
    min-height: 2.375rem;
    padding: 0.5rem;
    border: 0;
    border-radius: 0.5rem;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    text-align: start;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    list-style: none;
  }
  .item::-webkit-details-marker { display: none; }
  .item:hover { background: color-mix(in srgb, currentColor 7%, transparent); }
  .item:focus-visible {
    outline: 2px solid var(--accent-pri, currentColor);
    outline-offset: -2px;
  }
  .item[data-active] {
    background: color-mix(in srgb, var(--accent-pri, currentColor) 20%, transparent);
    font-weight: 600;
  }
  .icon {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 1.375rem;
    height: 1.375rem;
  }
  .icon[hidden] { display: none; }
  ::slotted([slot='icon']) { width: 1.25rem; height: 1.25rem; }
  .label {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .badge {
    flex: none;
    min-width: 1.25rem;
    padding: 0 0.375rem;
    box-sizing: border-box;
    border-radius: 999px;
    background: var(--accent-pri, currentColor);
    color: var(--text-on-accent, var(--text-color-inv, #fff));
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1.25rem;
    text-align: center;
  }

  :host([rail]) .item { justify-content: center; gap: 0; }
  :host([rail]) .label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  :host([rail]) .badge {
    position: absolute;
    top: 0.3rem;
    right: 0.3rem;
    min-width: 0.5rem;
    height: 0.5rem;
    padding: 0;
    overflow: hidden;
    font-size: 0;
  }
  :host([rail]) .item[data-initial]::before {
    content: attr(data-initial);
    display: inline-grid;
    place-items: center;
    width: 1.375rem;
    height: 1.375rem;
    font-weight: 600;
  }
`;

const initial = (label: string | undefined) => (label ?? '').trim().charAt(0).toUpperCase();

const hasIcon = (host: Element) => !!host.querySelector(':scope > [slot="icon"]');

/** Tracks whether the `icon` slot has content, for the rail's first-letter fallback. */
function iconSlot(host: PfComponent & { _icon: boolean }) {
  return html`<span class="icon" part="icon" ?hidden=${!host._icon}>
    <slot name="icon" @slotchange=${() => (host._icon = hasIcon(host))}></slot>
  </span>`;
}

/**
 * @category Navigation
 * @description A group of sidebar items: a list, named by its `label`.
 * Plain navigation, not an ARIA menu. The label hides on the icon rail.
 * @slot - `<pf-sidebar-item>`s and `<pf-sidebar-submenu>`s.
 * @prop label - A heading for the group.
 * @csspart label, list
 */
export class PfSidebarMenu extends PfComponent {
  static override properties = { label: { type: String } };
  declare label: string | undefined;

  static override styles = css`
    :host { display: block; }
    .label {
      padding: 0.75rem 0.5rem 0.25rem;
      color: var(--subtext-color, inherit);
      font-size: 0.75rem;
      white-space: nowrap;
    }
    :host([rail]) .label { display: none; }
    .list { display: flex; flex-direction: column; gap: 2px; }
  `;

  protected override render() {
    return html`
      ${this.label ? html`<div class="label" id="label" part="label">${this.label}</div>` : nothing}
      <div class="list" part="list" role="list" aria-labelledby=${this.label ? 'label' : nothing}><slot></slot></div>
    `;
  }
}

/**
 * @category Navigation
 * @description One sidebar entry: a link with `href`, otherwise a
 * button (listen for `click`). `active` marks the current page (`aria-current="page"`).
 * @slot - The label, if not given as `label`.
 * @slot icon - A decorative icon, shown on the icon rail. Without one the rail shows the label's first letter.
 * @slot actions - Controls after the row (a menu button, say), beside the link or button, not in it. Hidden on the rail.
 * @prop href - Makes it a link.
 * @prop target - The link's target.
 * @prop label - Its text.
 * @prop badge - A count or short note; a dot on the icon rail.
 * @prop active - The current page.
 * @csspart item, icon, label, badge, actions
 */
export class PfSidebarItem extends PfComponent {
  static override properties = {
    href: { type: String, reflect: true },
    target: { type: String },
    label: { type: String },
    badge: { type: String },
    active: { type: Boolean, reflect: true },
    _icon: { state: true },
    _actions: { state: true },
  };
  declare _actions: boolean;
  declare href: string | undefined;
  declare target: string | undefined;
  declare label: string | undefined;
  declare badge: string | undefined;
  declare active: boolean;
  declare _icon: boolean;

  static override styles = [
    css`
      :host { display: flex; align-items: center; gap: 0.25rem; }
      .item { flex: 1; min-width: 0; }
      .actions { display: flex; flex: none; align-items: center; gap: 0.25rem; }
      [hidden], :host([rail]) .actions { display: none; }
    `,
    row,
  ];

  constructor() {
    super();
    this.active = false;
    this._icon = false;
    this._actions = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
    this._icon = hasIcon(this);
    this._actions = !!this.querySelector(':scope > [slot="actions"]');
  }

  protected override render() {
    const content = html`
      ${iconSlot(this)}
      <span class="label" part="label"><slot>${this.label}</slot></span>
      ${this.badge ? html`<span class="badge" part="badge">${this.badge}</span>` : nothing}
    `;
    const letter = this._icon ? nothing : initial(this.label ?? this.textContent ?? '');
    const item = this.href
      ? html`<a class="item" part="item" href=${this.href} target=${this.target ?? nothing}
          aria-current=${this.active ? 'page' : nothing} ?data-active=${this.active} data-initial=${letter}>${content}</a>`
      : html`<button class="item" part="item" type="button" ?data-active=${this.active} data-initial=${letter}>${content}</button>`;
    return html`${item}<span class="actions" part="actions" ?hidden=${!this._actions}><slot name="actions" @slotchange=${this.#onActions}></slot></span>`;
  }

  #onActions = (event: Event): void => {
    this._actions = (event.target as HTMLSlotElement).assignedElements().length > 0;
  };

  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector<HTMLElement>('.item')?.focus(options);
  }
}

/**
 * @category Navigation
 * @description A group of items that opens and closes, on a native
 * `<details>`. The sidebar closes submenus when it collapses and reopens them when it expands; on
 * the icon rail an opened submenu is a flyout beside it.
 * @slot - `<pf-sidebar-item>`s (or more submenus).
 * @slot icon - A decorative icon.
 * @prop label - Its text.
 * @prop badge - A count or short note.
 * @prop open - Expanded. Reflected.
 * @prop active - Something inside is the current page; shown on the row while it is closed.
 * @event pf-toggle - Opened or closed; `detail.open`. Doesn't bubble. On the icon rail a mouse opens its
 * flyout by hovering, and moving away closes it.
 * @csspart summary, icon, label, badge, list
 */
export class PfSidebarSubmenu extends PfComponent {
  static override properties = {
    label: { type: String },
    badge: { type: String },
    open: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
    _icon: { state: true },
  };
  declare label: string | undefined;
  declare badge: string | undefined;
  declare open: boolean;
  declare active: boolean;
  declare _icon: boolean;

  static override styles = [
    css`
      :host { display: block; }
      .chevron {
        flex: none;
        width: 1rem;
        height: 1rem;
        transition: rotate var(--duration-fast, 0.15s);
      }
      :host([open]) .chevron { rotate: 180deg; }
      :host([rail]) .chevron { display: none; }
      /* An open submenu shows its active child instead; closed (or on the rail) the row shows it. */
      :host([open]:not([rail])) .item[data-active] { background: none; font-weight: inherit; }
      .list {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin-block: 2px 0.5rem;
        padding-inline-start: 2rem;
      }
      /* On the rail it is a flyout beside it (the sidebar places it). */
      :host([rail][open]) .list {
        position: fixed;
        top: var(--pf-flyout-top, 0);
        left: var(--pf-flyout-left, var(--pf-sidebar-rail, 3.5rem));
        right: var(--pf-flyout-right, auto);
        z-index: 30;
        box-sizing: border-box;
        min-width: 12rem;
        max-height: calc(100dvh - var(--pf-flyout-top, 0px) - 0.5rem);
        margin: 0 0.375rem;
        padding: 0.375rem;
        overflow-y: auto;
        border: 1px solid var(--surface2, rgb(0 0 0 / 0.1));
        border-radius: 0.75rem;
        background: var(--surface1, Canvas);
        color: var(--text-color, CanvasText);
        box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
      }
      @media (prefers-reduced-motion: reduce) {
        .chevron { transition: none; }
      }
    `,
    row,
  ];

  constructor() {
    super();
    this.open = false;
    this.active = false;
    this._icon = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
    this._icon = hasIcon(this);
    this.addEventListener('pointerenter', this.#onEnter);
    this.addEventListener('pointerleave', this.#onLeave);
  }

  protected override render() {
    return html`
      <details ?open=${this.open} @toggle=${this.#onToggle}>
        <summary class="item" part="summary" @click=${this.#onSummaryClick} ?data-active=${this.active} data-initial=${this._icon ? nothing : initial(this.label)}>
          ${iconSlot(this)}
          <span class="label" part="label">${this.label}</span>
          ${this.badge ? html`<span class="badge" part="badge">${this.badge}</span>` : nothing}
          <svg class="chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </summary>
        <div class="list" part="list" role="list"><slot></slot></div>
      </details>
    `;
  }

  #onToggle = (event: Event): void => {
    this.open = (event.target as HTMLDetailsElement).open;
  };

  /** On the icon rail a mouse opens the flyout by hovering, and leaving it (after a moment, to cross the gap) closes it. */
  #leave: ReturnType<typeof setTimeout> | undefined;

  #onEnter = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || !this.hasAttribute('rail')) return;
    clearTimeout(this.#leave);
    if (!this.open) this.#hovered = true;
    this.open = true;
  };

  /** Keyboard focus inside holds the flyout open (a click's focus doesn't). */
  #keyboardFocus(): boolean {
    return !!(this.renderRoot.querySelector(':focus-visible') ?? this.querySelector(':focus-visible, :has(:focus-visible)'));
  }

  /** Opened by hovering: a click on the row then keeps it open (the mouse closes it by leaving). */
  #hovered = false;

  #onSummaryClick = (event: MouseEvent): void => {
    if (this.#hovered && this.open && this.hasAttribute('rail')) event.preventDefault();
  };

  #onLeave = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || !this.hasAttribute('rail') || !this.open) return;
    clearTimeout(this.#leave);
    this.#leave = setTimeout(() => {
      if (this.hasAttribute('rail') && !this.matches(':hover') && !this.#keyboardFocus()) {
        this.open = false;
        this.#hovered = false;
      }
    }, 300);
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#leave);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (!this.open) this.#hovered = false;
    if (changed.has('open') && changed.get('open') !== undefined) {
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open } }));
    }
  }

  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector('summary')?.focus(options);
  }
}

if (!customElements.get('pf-sidebar-menu')) customElements.define('pf-sidebar-menu', PfSidebarMenu);
if (!customElements.get('pf-sidebar-item')) customElements.define('pf-sidebar-item', PfSidebarItem);
if (!customElements.get('pf-sidebar-submenu')) customElements.define('pf-sidebar-submenu', PfSidebarSubmenu);

declare global {
  interface HTMLElementTagNameMap {
    'pf-sidebar-menu': PfSidebarMenu;
    'pf-sidebar-item': PfSidebarItem;
    'pf-sidebar-submenu': PfSidebarSubmenu;
  }
}
