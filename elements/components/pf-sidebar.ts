import { PfEnhancer } from './base';

export type SidebarSide = 'left' | 'right';
export type SidebarMode = 'push' | 'over';
export type SidebarCollapsible = 'icon' | 'offcanvas' | 'none';

/** Below this width a push sidebar overlays the page, with a backdrop (as in pf-sidebar.css). */
const NARROW = '(max-width: 40rem)';
/** Arrow-key resize steps, in px (Shift for the fine step). */
const STEP = 16;
const FINE_STEP = 4;

/**
 * @category Navigation
 * @description A collapsible sidebar beside the page (ATUI's `at-sidebar` family) on
 * server-rendered markup: a `nav.pf-sidebar` (header, content, footer) and the page in
 * `.pf-sidebar__inset`. Menus are plain lists of links; submenus are `<details>`. Collapsed, the
 * sidebar shrinks to an icon rail (`collapsible="icon"`, submenus open as flyouts), slides away
 * (`offcanvas`) or stays (`none`). `mode="over"` lays it over the page instead of pushing it;
 * below 40rem a pushing sidebar overlays the page too, with a backdrop. `resizable` adds a drag
 * handle (arrow keys, Home and End too), remembered under `storage-key`. Buttons with
 * `data-sidebar-toggle` inside it, and elements with `data-sidebar="<id>"` anywhere, toggle it;
 * their `aria-expanded` and `aria-controls` are kept in step. Sidebars nest: put one in another's
 * inset for a second rail (ATUI's provider and inset).
 * @slot - `nav.pf-sidebar` (with `.pf-sidebar__header`, `__content`, `__footer`, and
 * `__resize` when resizable), an optional `.pf-sidebar__backdrop` and `.pf-sidebar__inset`.
 * @prop open - Expanded. Reflected; server-render it for the first paint.
 * @prop side - `left` (default) or `right`.
 * @prop mode - `push` (default) or `over`.
 * @prop collapsible - `icon` (default), `offcanvas` or `none`.
 * @prop backdrop - In `over` mode, a backdrop behind the open sidebar: the page goes inert and Esc
 * or a click outside closes it.
 * @prop resizable - The handle drags the width between `min-width` and `max-width` (CSS lengths).
 * @prop storage-key - With `resizable`, the width is kept in localStorage under this key.
 * @event pf-toggle - Expanded or collapsed, by any path; `detail.open`. Doesn't bubble.
 * @event pf-resize - The width changed by drag or keys; `detail.width` in px. Doesn't bubble.
 */
export class PfSidebar extends PfEnhancer {
  static override properties = {
    open: { type: Boolean, reflect: true },
    side: { type: String, reflect: true },
    mode: { type: String, reflect: true },
    collapsible: { type: String, reflect: true },
    backdrop: { type: Boolean },
    resizable: { type: Boolean },
    minWidth: { type: String, attribute: 'min-width' },
    maxWidth: { type: String, attribute: 'max-width' },
    storageKey: { type: String, attribute: 'storage-key' },
  };
  declare open: boolean;
  declare side: SidebarSide;
  declare mode: SidebarMode;
  declare collapsible: SidebarCollapsible;
  declare backdrop: boolean;
  declare resizable: boolean;
  declare minWidth: string;
  declare maxWidth: string;
  declare storageKey: string | undefined;

  #reported: boolean | undefined;
  #narrow: MediaQueryList | undefined;
  /** Submenus that were open when the sidebar collapsed, reopened when it expands. */
  #openSubmenus = new Set<HTMLDetailsElement>();
  /** The trigger that opened an overlay sidebar, to return focus to on close. */
  #opener: HTMLElement | null = null;
  #drag: { start: number; width: number } | null = null;

  constructor() {
    super();
    this.open = false;
    this.side = 'left';
    this.mode = 'push';
    this.collapsible = 'icon';
    this.backdrop = false;
    this.resizable = false;
    this.minWidth = '12rem';
    this.maxWidth = '32rem';
  }

  get panel(): HTMLElement | null {
    return this.querySelector(':scope > .pf-sidebar');
  }

  get inset(): HTMLElement | null {
    return this.querySelector(':scope > .pf-sidebar__inset');
  }

  show(): void {
    this.open = true;
  }

  close(): void {
    this.open = false;
  }

  toggle(): void {
    this.open = !this.open;
  }

  /** It lies over the page: `mode="over"`, or a pushing sidebar on a narrow screen. */
  get overlays(): boolean {
    return this.mode === 'over' || !!this.#narrow?.matches;
  }

  /** Open over the page with a backdrop: the page is inert, Esc and outside clicks close it. */
  get modal(): boolean {
    return this.open && this.collapsible !== 'none' && (this.mode === 'over' ? this.backdrop : !!this.#narrow?.matches);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#narrow ??= typeof matchMedia === 'function' ? matchMedia(NARROW) : undefined;
    // A pushing sidebar starts collapsed on a narrow screen rather than covering the page.
    if (this.#reported === undefined && this.#narrow?.matches && this.mode === 'push') this.open = false;
    this.#reported ??= this.open;
    this.#narrow?.addEventListener('change', this.#onNarrow);
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('toggle', this.#onSubmenuToggle, true);
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.ownerDocument.addEventListener('click', this.#onDocumentClick);
    this.ownerDocument.addEventListener('keydown', this.#onDocumentKey);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#narrow?.removeEventListener('change', this.#onNarrow);
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('toggle', this.#onSubmenuToggle, true);
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.ownerDocument.removeEventListener('click', this.#onDocumentClick);
    this.ownerDocument.removeEventListener('keydown', this.#onDocumentKey);
    this.#endDrag();
  }

  protected override firstUpdated(): void {
    const panel = this.panel;
    if (panel && !panel.id && this.id) panel.id = `${this.id}-panel`;
    if (this.resizable && this.storageKey) {
      const saved = Number(this.#storage()?.getItem(this.storageKey));
      if (saved > 0) this.#setWidth(saved, false);
    }
  }

  protected override updated(): void {
    const changed = this.#reported !== this.open;
    if (changed) {
      this.#reported = this.open;
      if (this.open) this.#restoreSubmenus();
      else this.#collapseSubmenus();
    }
    this.#sync();
    if (changed) {
      if (this.open && this.modal) this.#focusFirst();
      if (!this.open && this.#opener?.isConnected && this.contains(this.ownerDocument.activeElement)) this.#opener.focus();
      if (!this.open) this.#opener = null;
      this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open } }));
    }
  }

  /** Keeps triggers, the page's inertness and the resize handle in step with the state. */
  #sync(): void {
    const panel = this.panel;
    for (const trigger of this.#triggers()) {
      trigger.setAttribute('aria-expanded', String(this.open));
      if (panel?.id) trigger.setAttribute('aria-controls', panel.id);
    }
    const inset = this.inset;
    if (inset) inset.inert = this.modal;
    this.toggleAttribute('data-modal', this.modal);
    // Collapsed off-canvas, nothing inside may take focus.
    if (panel) panel.inert = !this.open && this.collapsible === 'offcanvas';
    this.#syncHandle();
    this.#syncRoom();
  }

  /**
   * Publishes the room the panel takes from the page as `--pf-sidebar-left` or `--pf-sidebar-right`
   * on the host, so fixed elements in the inset (which don't follow its width) can make room too.
   */
  #syncRoom(): void {
    const panel = this.panel;
    if (!panel) return;
    const rail = this.collapsible === 'icon' ? this.#resolve('var(--pf-sidebar-rail)') : 0;
    let room: number;
    if (this.overlays) room = rail;
    else if (this.open || this.collapsible === 'none') room = this.#resolve(getComputedStyle(panel).getPropertyValue('--pf-sidebar-width') || '16rem');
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

  /** `data-sidebar-toggle` buttons in this sidebar (not a nested one), and `data-sidebar="<id>"` anywhere. */
  #triggers(): HTMLElement[] {
    const own = [...this.querySelectorAll<HTMLElement>('[data-sidebar-toggle]')].filter((el) => el.closest('pf-sidebar') === this);
    const remote = this.id ? [...this.ownerDocument.querySelectorAll<HTMLElement>(`[data-sidebar="${CSS.escape(this.id)}"]`)] : [];
    return [...own, ...remote];
  }

  #ours(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('pf-sidebar') === this;
  }

  #onNarrow = (): void => {
    if (this.#narrow?.matches && this.mode === 'push') this.open = false;
    this.requestUpdate();
  };

  #onClick = (event: MouseEvent): void => {
    const target = event.target as Element;
    if (!this.#ours(target)) return;
    if (target.closest('[data-sidebar-toggle]')) {
      this.#opener = target.closest('[data-sidebar-toggle]');
      this.toggle();
      return;
    }
    if (target.closest('.pf-sidebar__backdrop')) {
      this.close();
      return;
    }
    // A link chosen in a sidebar that lies over the page closes it, and any open flyout.
    const link = target.closest('a.pf-sidebar__item');
    if (link && this.panel?.contains(link)) {
      this.#closeFlyouts();
      if (this.open && this.overlays && this.collapsible !== 'none') this.close();
    }
  };

  #onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Element;
    const remote = this.id ? target.closest?.(`[data-sidebar="${CSS.escape(this.id)}"]`) : null;
    if (remote) {
      this.#opener = remote as HTMLElement;
      this.toggle();
      return;
    }
    // A click outside an open flyout closes it.
    if (!this.open && !target.closest?.('.pf-sidebar__submenu[open]')) this.#closeFlyouts();
  };

  #onKey = (event: KeyboardEvent): void => {
    const handle = (event.target as Element).closest?.('.pf-sidebar__resize');
    if (handle && this.#ours(handle)) this.#onHandleKey(event);
  };

  /** Esc closes a flyout first, then a sidebar lying over the page. */
  #onDocumentKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    // A dialog or popover the focus is in (one opened from the sidebar, say) owns Esc.
    if (this.ownerDocument.activeElement?.closest('dialog[open], :popover-open')) return;
    const flyout = this.#flyouts()[0];
    if (flyout) {
      event.preventDefault();
      flyout.open = false;
      flyout.querySelector('summary')?.focus();
      return;
    }
    // Over the page (or focus is in it), or an off-canvas panel the focus is in, such as an editor.
    const focused = !!this.panel?.contains(this.ownerDocument.activeElement);
    const closes = this.overlays ? this.modal || focused : this.collapsible === 'offcanvas' && focused;
    if (this.open && this.collapsible !== 'none' && closes) {
      event.preventDefault();
      this.close();
    }
  };

  // ── Submenus ──────────────────────────────────────────────────────────────

  #submenus(): HTMLDetailsElement[] {
    return [...(this.panel?.querySelectorAll<HTMLDetailsElement>('details.pf-sidebar__submenu') ?? [])].filter(
      (el) => el.closest('pf-sidebar') === this,
    );
  }

  /** Collapsed to icons, an open submenu is a flyout beside the rail. */
  #flyouts(): HTMLDetailsElement[] {
    return this.open || this.collapsible !== 'icon' ? [] : this.#submenus().filter((d) => d.open);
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

  /** A submenu opened on the icon rail: close the others and place it beside its summary. */
  #onSubmenuToggle = (event: Event): void => {
    const details = event.target as HTMLDetailsElement;
    if (!(details instanceof HTMLDetailsElement) || !details.matches('.pf-sidebar__submenu') || !this.#ours(details)) return;
    if (!details.open || this.open || this.collapsible !== 'icon') return;
    for (const other of this.#flyouts()) if (other !== details) other.open = false;
    const summary = details.querySelector('summary')?.getBoundingClientRect();
    const rail = this.panel?.getBoundingClientRect();
    if (!summary || !rail) return;
    details.style.setProperty('--pf-flyout-top', `${Math.round(summary.top)}px`);
    details.style.setProperty(
      '--pf-flyout-inline',
      `${Math.round(this.side === 'right' ? innerWidth - rail.left : rail.right)}px`,
    );
  };

  // ── Focus ─────────────────────────────────────────────────────────────────

  #focusFirst(): void {
    const first = this.panel?.querySelector<HTMLElement>('a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])');
    first?.focus();
  }

  // ── Resizing ──────────────────────────────────────────────────────────────

  #handle(): HTMLElement | null {
    return this.panel?.querySelector(':scope > .pf-sidebar__resize') ?? null;
  }

  #storage(): Storage | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  }

  /** `min-width` and `max-width` in px, resolved by the browser (any CSS length). */
  #bounds(): { min: number; max: number } {
    const panel = this.panel;
    if (!panel) return { min: 0, max: Infinity };
    const min = this.#resolve(this.minWidth);
    const max = this.#resolve(this.maxWidth) || Infinity;
    return { min, max: Math.max(min, max) };
  }

  /** The open width: the one last set, else as rendered (not mid-transition). */
  #width(): number {
    const set = parseFloat(this.panel?.style.getPropertyValue('--pf-sidebar-width') ?? '');
    return set > 0 ? set : (this.panel?.getBoundingClientRect().width ?? 0);
  }

  #setWidth(px: number, report = true): void {
    const panel = this.panel;
    if (!panel) return;
    const { min, max } = this.#bounds();
    const width = Math.round(Math.min(max, Math.max(min, px)));
    panel.style.setProperty('--pf-sidebar-width', `${width}px`);
    this.#syncHandle(width, min, max);
    this.#syncRoom();
    if (report) this.dispatchEvent(new CustomEvent('pf-resize', { detail: { width } }));
  }

  #save(): void {
    const width = parseFloat(this.panel?.style.getPropertyValue('--pf-sidebar-width') ?? '');
    if (this.storageKey && width > 0) this.#storage()?.setItem(this.storageKey, String(width));
  }

  #syncHandle(width?: number, min?: number, max?: number): void {
    const handle = this.#handle();
    if (!handle) return;
    handle.hidden = !this.resizable || !this.open;
    if (handle.hidden) return;
    const bounds = min === undefined ? this.#bounds() : { min, max: max! };
    handle.setAttribute('aria-valuenow', String(Math.round(width ?? this.#width())));
    handle.setAttribute('aria-valuemin', String(Math.round(bounds.min)));
    if (Number.isFinite(bounds.max)) handle.setAttribute('aria-valuemax', String(Math.round(bounds.max)));
  }

  /** The handle sits on the sidebar's inner edge: towards the page grows it. */
  #grows(dx: number): number {
    return this.side === 'right' ? -dx : dx;
  }

  #onPointerDown = (event: PointerEvent): void => {
    const handle = (event.target as Element).closest?.('.pf-sidebar__resize');
    if (!handle || !this.#ours(handle) || !this.resizable || !this.open || event.button !== 0) return;
    event.preventDefault();
    this.#drag = { start: event.clientX, width: this.#width() };
    handle.setAttribute('data-dragging', '');
    this.setAttribute('data-resizing', '');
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
    this.#save();
  };

  #onHandleKey(event: KeyboardEvent): void {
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
  }
}

if (!customElements.get('pf-sidebar')) customElements.define('pf-sidebar', PfSidebar);

declare global {
  interface HTMLElementTagNameMap {
    'pf-sidebar': PfSidebar;
  }
}
