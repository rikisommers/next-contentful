import { css, html, nothing, svg, type PropertyValues } from 'lit';
import { RESIZING_CSS, composedClosest, composedContains, deepActiveElement, installGlobalStyles } from './base';
import { PfComponent } from './component';
import { PfSidebarSubmenu } from './pf-sidebar-menu';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { sidebar } from './messages/sidebar';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...sidebar };

export type SidebarSide = 'left' | 'right';
export type SidebarMode = 'push' | 'over';
export type SidebarCollapsible = 'icon' | 'offcanvas' | 'none';
/** Sidebar widths: `menu` (16rem) for navigation, `xs`–`xl` (320–700px) for panels. */
export type SidebarSize = 'menu' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** Below this width a push sidebar overlays the page, with a backdrop. */
const NARROW = '(max-width: 40rem)';
/** Arrow-key resize steps, in px (Shift for the fine step). */
const STEP = 16;
const FINE_STEP = 4;
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/**
 * Storage keys in use by resizable sidebars on the page. Two sharing one would overwrite each
 * other's width without any visible sign, so the second warns.
 */
const claimedKeys = new Map<string, number>();

/** The toggle's icon: a panel with an arrow, flipped by CSS to point the way it will move. */
export const sidebarIcon = svg`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2"/><path d="M7.25 4v12M12.5 8 10.5 10l2 2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * @category Navigation
 * @description A collapsible sidebar beside the page (no separate
 * provider or inset element). It renders its own panel, header toggle, backdrop and resize handle; the page
 * supplies content through slots. Collapsed, it shrinks to an icon rail (`collapsible="icon"`;
 * submenus open as flyouts), slides away (`offcanvas`) or stays (`none`). `mode="over"` lays it
 * over the page instead of pushing it; below 40rem a pushing sidebar overlays the page too, with a
 * backdrop. `resizable` adds a drag handle on the inner edge (arrow keys, Home and End too),
 * remembered under `storage-key`; the width never exceeds the space the sidebar is in.
 * `<pf-sidebar-trigger>` elements (and any element with `data-sidebar="<id>"`) toggle it; it keeps
 * their expanded state in step. Sidebars nest: put one in another's `page-content`.
 * @slot sidebar-header - More header content, beside the heading and the toggle.
 * @slot sidebar-content - The panel's content, usually `<pf-sidebar-menu>`s. Unslotted children go here too.
 * @slot sidebar-footer - The panel's footer.
 * @slot page-content - The page beside the sidebar.
 * @prop open - Expanded. Reflected.
 * @prop side - `left` (default) or `right`.
 * @prop mode - `push` (default) or `over`.
 * @prop collapsible - `icon` (default), `offcanvas` or `none`.
 * @prop backdrop - In `over` mode, a backdrop behind the open sidebar: the page goes inert and Esc
 * or a click outside closes it.
 * @prop size - `menu` (16rem, default), `xs` (320px), `sm`, `md`, `lg`, `xl` (700px). `--pf-sidebar-width` overrides it.
 * @prop label - The navigation landmark's name. Default "Sidebar".
 * @prop heading - Text at the top of the panel, beside the toggle.
 * @prop hide-trigger - No toggle in the header.
 * @prop flush - No padding around the content.
 * @prop resizable - The handle drags the width between `min-width` and `max-width` (CSS lengths;
 * `max-width="none"` for no limit but the space the sidebar is in). Can be turned on and off.
 * @prop storage-key - With `resizable`, the width is kept in localStorage under this key.
 * @event pf-toggle - Expanded or collapsed, by any path; `detail.open`. Doesn't bubble.
 * @event pf-resize - The width changed by drag or keys; `detail.width` in px. Doesn't bubble.
 * @csspart panel, header, content, footer, trigger, resize, backdrop, inset
 */
export class PfSidebar extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    open: { type: Boolean, reflect: true },
    side: { type: String, reflect: true },
    mode: { type: String, reflect: true },
    collapsible: { type: String, reflect: true },
    backdrop: { type: Boolean },
    size: { type: String, reflect: true },
    label: { type: String },
    heading: { type: String },
    hideTrigger: { type: Boolean, attribute: 'hide-trigger' },
    flush: { type: Boolean, reflect: true },
    resizable: { type: Boolean },
    minWidth: { type: String, attribute: 'min-width' },
    maxWidth: { type: String, attribute: 'max-width' },
    storageKey: { type: String, attribute: 'storage-key' },
    _header: { state: true },
    _footer: { state: true },
  };
  declare open: boolean;
  declare side: SidebarSide;
  declare mode: SidebarMode;
  declare collapsible: SidebarCollapsible;
  declare backdrop: boolean;
  declare size: SidebarSize;
  declare label: string | undefined;
  declare heading: string | undefined;
  declare hideTrigger: boolean;
  declare flush: boolean;
  declare resizable: boolean;
  declare minWidth: string;
  declare maxWidth: string;
  declare storageKey: string | undefined;
  declare _header: boolean;
  declare _footer: boolean;

  static override styles = css`
    :host {
      --pf-sidebar-rail: 3.5rem;
      --_size: 16rem;
      display: flex;
      position: relative;
      align-items: flex-start;
    }
    :host([side='right']) { flex-direction: row-reverse; }
    :host([size='xs']) { --_size: 320px; }
    :host([size='sm']) { --_size: 400px; }
    :host([size='md']) { --_size: 500px; }
    :host([size='lg']) { --_size: 600px; }
    :host([size='xl']) { --_size: 700px; }

    .panel {
      --_open: var(--pf-sidebar-width, var(--_size));
      --_current: var(--_open);
      /* The room kept in the page when it lies over it: the icon rail, or nothing. */
      --_flow: var(--pf-sidebar-rail);
      position: sticky;
      top: var(--pf-sidebar-top, 0);
      z-index: 20;
      display: flex;
      flex: none;
      flex-direction: column;
      box-sizing: border-box;
      width: var(--_current);
      height: var(--pf-sidebar-height, calc(100dvh - var(--pf-sidebar-top, 0px)));
      background: var(--token-sidebar-background, var(--surface1, Canvas));
      color: var(--token-sidebar-foreground, var(--text-color, CanvasText));
      border-right: 1px solid var(--token-sidebar-border, var(--surface2, rgb(0 0 0 / 0.1)));
      transition:
        width var(--duration-base, 0.3s) var(--ease-out-cubic, ease),
        margin var(--duration-base, 0.3s) var(--ease-out-cubic, ease),
        visibility 0s;
    }
    :host([side='right']) .panel {
      border-right: 0;
      border-left: 1px solid var(--token-sidebar-border, var(--surface2, rgb(0 0 0 / 0.1)));
    }
    :host(:is([collapsible='offcanvas'], [collapsible='none'])) .panel { --_flow: 0px; }

    /* Collapsed: an icon rail, or off canvas (gone, and nothing inside can take focus). */
    :host(:not([open])) .panel { overflow: clip; }
    :host(:not([open], [collapsible='offcanvas'], [collapsible='none'])) .panel { --_current: var(--pf-sidebar-rail); }
    :host([collapsible='offcanvas']:not([open])) .panel {
      --_current: 0px;
      visibility: hidden;
      border-width: 0;
      transition-property: width, margin, visibility;
      transition-delay: 0s, 0s, var(--duration-base, 0.3s);
    }

    /* Over the page: a negative margin gives the page back the room the panel takes beyond its flow. */
    :host([mode='over']) .panel { margin-right: calc(var(--_flow) - var(--_current)); }
    :host([mode='over'][side='right']) .panel {
      margin-right: 0;
      margin-left: calc(var(--_flow) - var(--_current));
    }
    @media (max-width: 40rem) {
      :host(:not([mode='over'])) .panel { margin-right: calc(var(--_flow) - var(--_current)); }
      :host(:not([mode='over'])[side='right']) .panel {
        margin-right: 0;
        margin-left: calc(var(--_flow) - var(--_current));
      }
    }

    .inset { flex: 1 1 0; min-width: 0; }

    .backdrop { display: none; }
    :host([data-modal]) .backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 19;
      background: rgb(0 0 0 / 0.35);
      opacity: 1;
      transition: opacity var(--duration-base, 0.3s) var(--ease-out-cubic, ease);
    }
    @starting-style {
      :host([data-modal]) .backdrop { opacity: 0; }
    }

    .header, .content, .footer {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      box-sizing: border-box;
      min-width: 0;
      padding: 0.5rem;
    }
    [hidden] { display: none !important; }
    .header {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      min-height: 3rem;
    }
    .content {
      flex: 1 1 auto;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    :host([flush]) .content { padding: 0; }
    .title {
      flex: 1 1 auto;
      overflow: hidden;
      padding-inline: 0.5rem;
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    :host(:not([open])) .header { justify-content: center; }
    :host(:not([open])) .title,
    :host(:not([open])) .header > slot { display: none; }

    .trigger {
      display: inline-grid;
      flex: none;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      padding: 0;
      border: 0;
      border-radius: 0.5rem;
      background: none;
      color: inherit;
      cursor: pointer;
    }
    .trigger:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    .trigger:focus-visible {
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: -2px;
    }
    .trigger svg {
      width: 1.25rem;
      height: 1.25rem;
      transition: scale var(--duration-fast, 0.15s);
    }
    /* Its icon points the way it will move the sidebar. */
    :host(:not([open])) .trigger svg,
    :host([side='right'][open]) .trigger svg { scale: -1 1; }

    /* The handle straddles the inner edge, wider than the border so it is easy to grab. */
    .resize {
      position: absolute;
      top: 0;
      right: -5px;
      bottom: 0;
      z-index: 1;
      width: 9px;
      cursor: col-resize;
      touch-action: none;
    }
    :host([side='right']) .resize { right: auto; left: -5px; }
    .resize:is(:hover, :focus-visible, [data-dragging])::after {
      content: '';
      position: absolute;
      inset: 0 3px;
      border-radius: 2px;
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
    }
    .resize:focus-visible { outline: none; }
    :host([data-resizing]) { cursor: col-resize; user-select: none; }
    :host([data-resizing]) .panel { transition: none; }

    @media (prefers-reduced-motion: reduce) {
      .panel, .backdrop, .trigger svg {
        transition-duration: 0s !important;
        transition-delay: 0s !important;
      }
    }
  `;

  #reported: boolean | undefined;
  #narrow: MediaQueryList | undefined;
  /** Submenus that were open when the sidebar collapsed, reopened when it expands. */
  #openSubmenus = new Set<PfSidebarSubmenu>();
  /** The trigger that opened the sidebar, to return focus to on close. */
  #opener: HTMLElement | null = null;
  #drag: { start: number; width: number } | null = null;
  /** The width the user chose (dragged, keyed or remembered); shown clamped to the room there is. */
  #preferred: number | undefined;
  #claimedKey: string | undefined;
  #room: ResizeObserver | undefined;
  #children: MutationObserver | undefined;
  #ready = false;

  constructor() {
    super();
    this.open = false;
    this.side = 'left';
    this.mode = 'push';
    this.collapsible = 'icon';
    this.backdrop = false;
    this.size = 'menu';
    this.hideTrigger = false;
    this.flush = false;
    this.resizable = false;
    this.minWidth = '12rem';
    this.maxWidth = '32rem';
    this._header = false;
    this._footer = false;
  }

  /** The panel (the navigation landmark) in the shadow root. */
  get panel(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }

  /** The page beside it, in the shadow root. */
  get inset(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.inset') ?? null;
  }

  /** Opens it; `opener` gets the focus back when it closes. */
  show(opener?: HTMLElement): void {
    if (opener) this.#opener = opener;
    this.open = true;
  }

  close(): void {
    this.open = false;
  }

  toggle(opener?: HTMLElement): void {
    if (this.open) this.close();
    else this.show(opener);
  }

  /** It lies over the page: `mode="over"`, or a pushing sidebar on a narrow screen. */
  get overlays(): boolean {
    return this.mode === 'over' || !!this.#narrow?.matches;
  }

  /** Open over the page with a backdrop: the page is inert, Esc and outside clicks close it. */
  get modal(): boolean {
    return this.open && this.collapsible !== 'none' && (this.mode === 'over' ? this.backdrop : !!this.#narrow?.matches);
  }

  /** Collapsed to the icon rail. */
  get #rail(): boolean {
    return !this.open && this.collapsible === 'icon';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    installGlobalStyles(this.ownerDocument, 'resizing', RESIZING_CSS);
    this.#narrow ??= typeof matchMedia === 'function' ? matchMedia(NARROW) : undefined;
    // A pushing sidebar starts collapsed on a narrow screen rather than covering the page.
    if (this.#reported === undefined && this.#narrow?.matches && this.mode === 'push') this.open = false;
    this.#reported ??= this.open;
    this.#narrow?.addEventListener('change', this.#onNarrow);
    this.addEventListener('click', this.#onClick);
    this.addEventListener('pf-toggle', this.#onSubmenuToggle, true);
    this.ownerDocument.addEventListener('click', this.#onDocumentClick);
    this.ownerDocument.addEventListener('keydown', this.#onDocumentKey);
    // Menus and items the page adds later get the rail state too.
    this.#children ??= new MutationObserver(() => this.#syncChildren());
    this.#children.observe(this, { childList: true, subtree: true });
    if (this.#ready) this.#applyResizable(false);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#narrow?.removeEventListener('change', this.#onNarrow);
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('pf-toggle', this.#onSubmenuToggle, true);
    this.ownerDocument.removeEventListener('click', this.#onDocumentClick);
    this.ownerDocument.removeEventListener('keydown', this.#onDocumentKey);
    this.#children?.disconnect();
    this.#endDrag();
    this.#room?.disconnect();
    this.#claimKey(undefined);
  }

  protected override render() {
    const offcanvas = !this.open && this.collapsible === 'offcanvas';
    const trigger = !this.hideTrigger && this.collapsible !== 'none';
    const header = Boolean(this.heading) || trigger || this._header;
    const handle = this.resizable && this.open;
    return html`
      <nav class="panel" part="panel" aria-label=${(this.label ?? this.#i18n.t.sidebar)} ?inert=${offcanvas}>
        <div class="header" part="header" ?hidden=${!header}>
          ${this.heading ? html`<span class="title">${this.heading}</span>` : nothing}
          <slot name="sidebar-header" @slotchange=${this.#onHeaderSlot}></slot>
          ${trigger
            ? html`<button class="trigger" part="trigger" type="button" aria-expanded=${String(this.open)}
                aria-label=${this.heading || (this.label ?? this.#i18n.t.sidebar)} @click=${this.#onTrigger}>${sidebarIcon}</button>`
            : nothing}
        </div>
        <div class="content" part="content"><slot name="sidebar-content"></slot><slot></slot></div>
        <div class="footer" part="footer" ?hidden=${!this._footer}>
          <slot name="sidebar-footer" @slotchange=${this.#onFooterSlot}></slot>
        </div>
        ${handle
          ? html`<div class="resize" part="resize" role="separator" aria-orientation="vertical" aria-label=${format(this.#i18n.t.resizeLabel, { label: this.label ?? this.#i18n.t.sidebar })}
              tabindex="0" @pointerdown=${this.#onPointerDown} @keydown=${this.#onHandleKey}></div>`
          : nothing}
      </nav>
      <div class="backdrop" part="backdrop" aria-hidden="true" @click=${() => this.close()}></div>
      <div class="inset" part="inset" ?inert=${this.modal}><slot name="page-content"></slot></div>
    `;
  }

  protected override firstUpdated(): void {
    this.#applyResizable(true);
  }

  protected override updated(props: PropertyValues<this>): void {
    // Resizing settings changed after the first render: turned on or off, new bounds or a new key.
    if (this.#ready && ['resizable', 'minWidth', 'maxWidth', 'storageKey'].some((key) => props.has(key as keyof PfSidebar))) {
      this.#applyResizable(props.has('resizable') || props.has('storageKey'));
    }
    this.#ready = true;
    const changed = this.#reported !== this.open;
    if (changed) {
      this.#reported = this.open;
      if (this.open) this.#restoreSubmenus();
      else this.#collapseSubmenus();
    }
    this.#sync();
    if (changed) {
      // Opened over the page, or out from off canvas (where nothing was there to use): focus goes in,
      // so keys and Esc work there at once. Opening a rail or a fixed sidebar leaves focus alone.
      if (this.open && (this.modal || this.collapsible === 'offcanvas')) this.#focusFirst();
      if (!this.open && this.#opener?.isConnected && composedContains(this, deepActiveElement(this.ownerDocument))) this.#opener.focus();
      if (!this.open) this.#opener = null;
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open } }));
    }
  }

  #onHeaderSlot = (event: Event): void => {
    this._header = (event.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  };

  #onFooterSlot = (event: Event): void => {
    this._footer = (event.target as HTMLSlotElement).assignedNodes({ flatten: true }).length > 0;
  };

  #onTrigger = (event: Event): void => {
    this.toggle(event.currentTarget as HTMLElement);
  };

  /** Keeps triggers, the modal state, the rail and the room it takes in step. */
  #sync(): void {
    for (const trigger of this.#triggers()) {
      if (trigger.localName === 'pf-sidebar-trigger') {
        (trigger as PfSidebarTrigger).expanded = this.open;
        (trigger as PfSidebarTrigger).side = this.side;
      } else {
        trigger.setAttribute('aria-expanded', String(this.open));
        if (this.id) trigger.setAttribute('aria-controls', this.id);
      }
    }
    this.toggleAttribute('data-modal', this.modal);
    this.#syncChildren();
    this.#syncHandle();
    this.#syncRoom();
  }

  /** Top-level menus, items and submenus show the rail; submenus inside them don't (they fly out). */
  #syncChildren(): void {
    const rail = this.#rail;
    for (const menu of this.children) {
      if (menu.localName !== 'pf-sidebar-menu') continue;
      menu.toggleAttribute('rail', rail);
      for (const item of menu.children) {
        if (item.localName === 'pf-sidebar-item' || item.localName === 'pf-sidebar-submenu') item.toggleAttribute('rail', rail);
      }
    }
  }

  /**
   * Publishes the room the panel takes from the page as `--pf-sidebar-left` or `--pf-sidebar-right`
   * on the host, so fixed elements in the page (which don't follow its width) can make room too.
   */
  #syncRoom(): void {
    if (!this.panel) return;
    const rail = this.collapsible === 'icon' ? this.#resolve('var(--pf-sidebar-rail)') : 0;
    let room: number;
    if (this.overlays) room = rail;
    else if (this.open || this.collapsible === 'none') room = this.#resolve('var(--_open)');
    else room = rail;
    this.style.setProperty(`--pf-sidebar-${this.side === 'right' ? 'right' : 'left'}`, `${Math.round(room)}px`);
  }

  /** A CSS length in px, resolved in the panel (rem, var(), px…). */
  #resolve(length: string): number {
    const panel = this.panel;
    if (!panel) return 0;
    const probe = this.ownerDocument.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;width:${length}`;
    panel.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  }

  /**
   * `<pf-sidebar-trigger>`s for this sidebar (by `target`, or inside it without one) and elements
   * with `data-sidebar="<id>"` anywhere.
   */
  #triggers(): HTMLElement[] {
    const doc = this.ownerDocument;
    const id = this.id ? CSS.escape(this.id) : '';
    const targeted = id ? [...doc.querySelectorAll<HTMLElement>(`pf-sidebar-trigger[target="${id}"], [data-sidebar="${id}"]`)] : [];
    const own = [...this.querySelectorAll<HTMLElement>('pf-sidebar-trigger:not([target])')].filter((el) => el.closest('pf-sidebar') === this);
    return [...targeted, ...own];
  }

  #onNarrow = (): void => {
    if (this.#narrow?.matches && this.mode === 'push') this.open = false;
    this.requestUpdate();
  };

  /** A link chosen in a sidebar that lies over the page closes it, and any open flyout. */
  #onClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const item = path.find((el): el is HTMLElement => el instanceof HTMLElement && el.localName === 'pf-sidebar-item' && el.hasAttribute('href'));
    if (!item || !composedContains(this.panel, item)) return;
    this.#closeFlyouts();
    if (this.open && this.overlays && this.collapsible !== 'none') this.close();
  };

  #onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Element;
    const remote = this.id ? target.closest?.(`[data-sidebar="${CSS.escape(this.id)}"]`) : null;
    if (remote) {
      this.toggle(remote as HTMLElement);
      return;
    }
    // A click outside an open flyout closes it.
    if (!this.open && !event.composedPath().some((el) => el instanceof PfSidebarSubmenu && el.open)) this.#closeFlyouts();
  };

  /** Esc closes a flyout first, then a sidebar lying over the page. */
  #onDocumentKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const active = deepActiveElement(this.ownerDocument);
    // A dialog or popover the focus is in (one opened from the sidebar, say) owns Esc.
    // (Looked for across shadow roots: <pf-dialog> keeps its <dialog> in one.)
    if (composedClosest(active, 'dialog[open], :popover-open')) return;
    const flyout = this.#flyouts()[0];
    if (flyout) {
      event.preventDefault();
      flyout.open = false;
      flyout.focus();
      return;
    }
    // Over the page (or focus is in it), or an off-canvas panel the focus is in, such as an editor.
    const focused = composedContains(this.panel, active);
    const closes = this.overlays ? this.modal || focused : this.collapsible === 'offcanvas' && focused;
    if (this.open && this.collapsible !== 'none' && closes) {
      event.preventDefault();
      this.close();
    }
  };

  // ── Submenus ──────────────────────────────────────────────────────────────

  #submenus(): PfSidebarSubmenu[] {
    const panel = this.panel;
    return [...this.querySelectorAll<PfSidebarSubmenu>('pf-sidebar-submenu')].filter((el) => composedContains(panel, el));
  }

  /** Collapsed to icons, an open submenu is a flyout beside the rail. */
  #flyouts(): PfSidebarSubmenu[] {
    return this.#rail ? this.#submenus().filter((d) => d.open) : [];
  }

  #closeFlyouts(): void {
    for (const flyout of this.#flyouts()) flyout.open = false;
  }

  #collapseSubmenus(): void {
    this.#openSubmenus = new Set(this.#submenus().filter((d) => d.open));
    for (const d of this.#openSubmenus) d.open = false;
  }

  #restoreSubmenus(): void {
    for (const d of this.#submenus()) d.open = this.#openSubmenus.has(d);
    this.#openSubmenus.clear();
  }

  /** A submenu opened on the icon rail: close the others and place it beside the rail. */
  #onSubmenuToggle = (event: Event): void => {
    const submenu = event.target;
    if (!(submenu instanceof PfSidebarSubmenu) || !submenu.open || !this.#rail || !composedContains(this.panel, submenu)) return;
    for (const other of this.#flyouts()) if (other !== submenu) other.open = false;
    const row = submenu.getBoundingClientRect();
    const rail = this.panel!.getBoundingClientRect();
    submenu.style.setProperty('--pf-flyout-top', `${Math.round(row.top)}px`);
    if (this.side === 'right') {
      submenu.style.setProperty('--pf-flyout-left', 'auto');
      submenu.style.setProperty('--pf-flyout-right', `${Math.round(innerWidth - rail.left)}px`);
    } else {
      submenu.style.setProperty('--pf-flyout-left', `${Math.round(rail.right)}px`);
      submenu.style.setProperty('--pf-flyout-right', 'auto');
    }
  };

  // ── Focus ─────────────────────────────────────────────────────────────────

  /** The first focusable content (header, then content, then footer), else the header toggle. */
  #focusFirst(): void {
    const slots = [...this.renderRoot.querySelectorAll<HTMLSlotElement>('.panel slot')];
    for (const el of slots.flatMap((slot) => slot.assignedElements({ flatten: true }))) {
      const candidates = [el, ...el.querySelectorAll(FOCUSABLE)].filter(
        (c): c is HTMLElement => c instanceof HTMLElement && c.matches(FOCUSABLE) && !c.closest('[hidden], [inert]') && c.getClientRects().length > 0,
      );
      if (candidates[0]) {
        candidates[0].focus();
        return;
      }
    }
    this.renderRoot.querySelector<HTMLElement>('.trigger')?.focus();
  }

  // ── Resizing ──────────────────────────────────────────────────────────────

  #handle(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.resize') ?? null;
  }

  #storage(): Storage | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  }

  /**
   * `min-width` and `max-width` in px, resolved by the browser (any CSS length; `none` for no
   * limit). The width never exceeds the space the sidebar is in.
   */
  #bounds(): { min: number; max: number } {
    if (!this.panel) return { min: 0, max: Infinity };
    const min = this.#resolve(this.minWidth);
    let max = this.maxWidth === 'none' ? Infinity : this.#resolve(this.maxWidth) || Infinity;
    const room = this.getBoundingClientRect().width;
    if (room > 0) max = Math.min(max, room);
    return { min, max: Math.max(min, max) };
  }

  /**
   * Applies `resizable`, its bounds and its key: on, the remembered (or last chosen) width within
   * the bounds, and a watch on the space the sidebar is in; off, the width its size gives.
   */
  #applyResizable(reload: boolean): void {
    const panel = this.panel;
    this.#claimKey(this.resizable ? this.storageKey : undefined);
    if (!panel) return;
    if (!this.resizable) {
      this.#endDrag();
      this.#room?.disconnect();
      panel.style.removeProperty('--pf-sidebar-width');
      this.#preferred = undefined;
      this.#syncRoom();
      return;
    }
    if (reload && this.storageKey) {
      const saved = Number(this.#storage()?.getItem(this.storageKey));
      if (saved > 0) this.#preferred = saved;
    }
    if (this.#preferred !== undefined) this.#setWidth(this.#preferred, false, false);
    if (typeof ResizeObserver === 'function') {
      this.#room ??= new ResizeObserver(this.#onRoom);
      this.#room.observe(this);
    }
    this.#syncHandle();
  }

  /** The space the sidebar is in changed: keep the chosen width, within the room there is now. */
  #onRoom = (): void => {
    if (this.resizable && !this.#drag && this.#preferred !== undefined) this.#setWidth(this.#preferred, true, false);
  };

  #claimKey(key: string | undefined): void {
    if (key === this.#claimedKey) return;
    const old = this.#claimedKey;
    if (old !== undefined) {
      const count = (claimedKeys.get(old) ?? 1) - 1;
      if (count > 0) claimedKeys.set(old, count);
      else claimedKeys.delete(old);
    }
    this.#claimedKey = key;
    if (key === undefined) return;
    const count = claimedKeys.get(key) ?? 0;
    if (count > 0) console.warn(`pf-sidebar: storage-key "${key}" is used by another resizable sidebar on this page; give each its own, or they overwrite each other's width.`);
    claimedKeys.set(key, count + 1);
  }

  /** The open width: the one last set, else as rendered (not mid-transition). */
  #width(): number {
    const set = parseFloat(this.panel?.style.getPropertyValue('--pf-sidebar-width') ?? '');
    return set > 0 ? set : (this.panel?.getBoundingClientRect().width ?? 0);
  }

  /**
   * Sets the open width within the bounds. `choose` records it as the user's choice (a drag or a
   * key); a clamp to the room there is doesn't, so the width comes back when the room does.
   */
  #setWidth(px: number, report = true, choose = true): void {
    const panel = this.panel;
    if (!panel) return;
    const { min, max } = this.#bounds();
    const width = Math.round(Math.min(max, Math.max(min, px)));
    const before = panel.style.getPropertyValue('--pf-sidebar-width');
    panel.style.setProperty('--pf-sidebar-width', `${width}px`);
    if (choose) this.#preferred = width;
    this.#syncHandle(width, min, max);
    this.#syncRoom();
    if (report && (choose || before !== `${width}px`)) this.dispatchEvent(new CustomEvent('pf-resize', { detail: { width } }));
  }

  /** Remembers the width the user chose (not one clamped to a narrow window). */
  #save(): void {
    const width = this.#preferred;
    if (!this.storageKey || !width) return;
    try {
      this.#storage()?.setItem(this.storageKey, String(width));
    } catch {
      // No storage (private browsing, quota): resizing still works, it just isn't remembered.
    }
  }

  #syncHandle(width?: number, min?: number, max?: number): void {
    const handle = this.#handle();
    if (!handle) return;
    const bounds = min === undefined ? this.#bounds() : { min, max: max! };
    handle.setAttribute('aria-valuenow', String(Math.round(width ?? this.#width())));
    handle.setAttribute('aria-valuemin', String(Math.round(bounds.min)));
    if (Number.isFinite(bounds.max)) handle.setAttribute('aria-valuemax', String(Math.round(bounds.max)));
    else handle.removeAttribute('aria-valuemax');
  }

  /** The handle sits on the sidebar's inner edge: towards the page grows it. */
  #grows(dx: number): number {
    return this.side === 'right' ? -dx : dx;
  }

  #onPointerDown = (event: PointerEvent): void => {
    if (!this.resizable || !this.open || event.button !== 0) return;
    event.preventDefault();
    this.#drag = { start: event.clientX, width: this.#width() };
    this.#handle()?.setAttribute('data-dragging', '');
    this.setAttribute('data-resizing', '');
    // The resize cursor and no text selection on the whole page, even outside the sidebar.
    this.ownerDocument.documentElement.setAttribute('data-pf-resizing', 'x');
    this.ownerDocument.addEventListener('pointermove', this.#onPointerMove);
    this.ownerDocument.addEventListener('pointerup', this.#endDrag);
    this.ownerDocument.addEventListener('pointercancel', this.#endDrag);
  };

  #onPointerMove = (event: PointerEvent): void => {
    if (this.#drag) this.#setWidth(this.#drag.width + this.#grows(event.clientX - this.#drag.start));
  };

  #endDrag = (): void => {
    this.ownerDocument.removeEventListener('pointermove', this.#onPointerMove);
    this.ownerDocument.removeEventListener('pointerup', this.#endDrag);
    this.ownerDocument.removeEventListener('pointercancel', this.#endDrag);
    if (!this.#drag) return;
    this.#drag = null;
    this.#handle()?.removeAttribute('data-dragging');
    this.removeAttribute('data-resizing');
    this.ownerDocument.documentElement.removeAttribute('data-pf-resizing');
    this.#save();
  };

  #onHandleKey = (event: KeyboardEvent): void => {
    if (!this.resizable || !this.open) return;
    const step = event.shiftKey ? FINE_STEP : STEP;
    const { min, max } = this.#bounds();
    let width: number | undefined;
    if (event.key === 'ArrowRight') width = this.#width() + this.#grows(step);
    else if (event.key === 'ArrowLeft') width = this.#width() - this.#grows(step);
    else if (event.key === 'Home') width = min;
    else if (event.key === 'End' && Number.isFinite(max)) width = max;
    if (width === undefined) return;
    event.preventDefault();
    this.#setWidth(width);
    this.#save();
  };
}

/**
 * @category Navigation
 * @description A button that opens and closes a `<pf-sidebar>`:
 * the one named by `target`, or the sidebar it is in. The sidebar keeps `expanded` in step.
 * @slot - Its content; the sidebar icon by default.
 * @prop target - The sidebar's `id`. Leave it out inside a sidebar.
 * @prop label - Its accessible name. Default "Toggle sidebar".
 * @prop expanded - Whether the sidebar is open (set by the sidebar). Reflected.
 * @prop side - The sidebar's side (set by it), so the icon points the right way.
 * @csspart button
 */
export class PfSidebarTrigger extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    target: { type: String, reflect: true },
    label: { type: String },
    expanded: { type: Boolean, reflect: true },
    side: { type: String, reflect: true },
  };
  declare target: string | undefined;
  declare label: string | undefined;
  declare expanded: boolean;
  declare side: SidebarSide;

  static override styles = css`
    :host { display: inline-flex; border-radius: 0.5rem; }
    button {
      display: inline-grid;
      place-items: center;
      min-width: 2.25rem;
      min-height: 2.25rem;
      padding: 0;
      border: 0;
      border-radius: inherit;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    button:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    button:focus-visible {
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: 2px;
    }
    svg {
      width: 1.25rem;
      height: 1.25rem;
      transition: scale var(--duration-fast, 0.15s);
    }
    :host(:not([expanded])) svg,
    :host([side='right'][expanded]) svg { scale: -1 1; }
    :host([side='right']:not([expanded])) svg { scale: 1 1; }
    @media (prefers-reduced-motion: reduce) {
      svg { transition: none; }
    }
  `;

  constructor() {
    super();
    this.expanded = false;
    this.side = 'left';
  }

  /** The sidebar it toggles. */
  get sidebar(): PfSidebar | null {
    const found = this.target ? this.ownerDocument.getElementById(this.target) : this.closest('pf-sidebar');
    return found instanceof PfSidebar ? found : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Reads the sidebar's state at once, rather than waiting for its next change.
    const sidebar = this.sidebar;
    if (sidebar) {
      this.expanded = sidebar.open;
      this.side = sidebar.side;
    }
  }

  protected override render() {
    return html`<button part="button" type="button" aria-expanded=${String(this.expanded)} aria-label=${(this.label ?? this.#i18n.t.toggleSidebar)}
      @click=${this.#onClick}><slot>${sidebarIcon}</slot></button>`;
  }

  #onClick = (): void => {
    this.sidebar?.toggle(this);
  };

  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector('button')?.focus(options);
  }
}

if (!customElements.get('pf-sidebar-trigger')) customElements.define('pf-sidebar-trigger', PfSidebarTrigger);
if (!customElements.get('pf-sidebar')) customElements.define('pf-sidebar', PfSidebar);

declare global {
  interface HTMLElementTagNameMap {
    'pf-sidebar': PfSidebar;
    'pf-sidebar-trigger': PfSidebarTrigger;
  }
}
