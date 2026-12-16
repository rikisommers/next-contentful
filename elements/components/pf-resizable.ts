import { PfEnhancer } from './base';
import { ResizeController, type ResizeDirection, type ResizablePanelEntry } from './resize-controller';

export type { ResizeDirection, ResizablePanelEntry };

/** Arrow-key steps, in percentage points of the group (Shift for the fine step), as in ATUI. */
const STEP = 5;
const FINE_STEP = 1;
const PANEL = 'pf-resizable-panel';
const HANDLE = 'pf-resizable-handle';

let generated = 0;

/**
 * @category Layout
 * @description One section of a `<pf-resizable>` group (ATUI's `at-resizable-panel`). Sizes are
 * percent of the group. Until the group has loaded it shows its `default-size`; after that the
 * group sets its size as it is dragged, keyed, collapsed or restored.
 * @slot - The panel's content.
 * @prop default-size - Its share of the group. Leave it out to take the space the sized panels leave.
 * @prop min-size - Default 10.
 * @prop max-size - Default 100.
 * @prop collapsible - Dragged near its minimum it snaps shut, to `collapsed-size` (default 0).
 * @prop collapsed-size - Its size when collapsed.
 * @event pf-resize - Its size changed; `detail.size` (percent, or null while unsized). Doesn't bubble.
 * @event pf-collapse - It collapsed or expanded; `detail.collapsed`. Doesn't bubble.
 */
export class PfResizablePanel extends PfEnhancer {
  static override properties = {
    defaultSize: { type: Number, attribute: 'default-size' },
    minSize: { type: Number, attribute: 'min-size' },
    maxSize: { type: Number, attribute: 'max-size' },
    collapsible: { type: Boolean, reflect: true },
    collapsedSize: { type: Number, attribute: 'collapsed-size' },
  };
  declare defaultSize: number | undefined;
  declare minSize: number | undefined;
  declare maxSize: number | undefined;
  declare collapsible: boolean;
  declare collapsedSize: number | undefined;

  constructor() {
    super();
    this.collapsible = false;
  }

  get group(): PfResizable | null {
    return this.parentElement instanceof PfResizable ? this.parentElement : null;
  }

  /** Percent of the group, or null while it takes the space left over. */
  get size(): number | null {
    return this.group?.sizes.find((p) => p.id === this.id)?.size ?? null;
  }

  get collapsed(): boolean {
    return this.hasAttribute('data-collapsed');
  }

  collapse(): void {
    this.group?.collapse(this.id);
  }

  expand(): void {
    this.group?.expand(this.id);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.id) this.id = `pf-resizable-panel-${++generated}`;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
  }

  protected override updated(changed: Map<string, unknown>): void {
    // The first paint shows the default share; the group takes over once it has registered this panel.
    if (changed.has('defaultSize') && !this.group?.has(this)) {
      this.style.flex = this.defaultSize === undefined ? '' : `0 1 ${this.defaultSize}%`;
    }
    // Settings changed later: the group registers the panel again, keeping its size.
    if (this.#settled) this.group?.refresh(this);
    this.#settled = true;
  }

  #settled = false;
}

/**
 * @category Layout
 * @description The separator between two `<pf-resizable-panel>`s (ATUI's `at-resizable-handle`):
 * drag it, or focus it and use the arrow keys (5%, 1% with Shift), Home and End; Enter collapses or
 * expands the collapsible panel beside it, and a double click resets both to their default sizes.
 * The group sets its role, orientation and value.
 * @prop label - Names the separator, e.g. "Resize files".
 * @prop grip - A small grip in the middle (ATUI `has_grip`).
 */
export class PfResizableHandle extends PfEnhancer {
  static override properties = {
    label: { type: String },
    grip: { type: Boolean, reflect: true },
  };
  declare label: string | undefined;
  declare grip: boolean;

  constructor() {
    super();
    this.grip = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('role', 'separator');
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label);
      else this.removeAttribute('aria-label');
    }
    if (changed.has('grip')) {
      const existing = this.querySelector(':scope > .pf-resizable__grip');
      if (this.grip && !existing) {
        const grip = this.ownerDocument.createElement('span');
        grip.className = 'pf-resizable__grip';
        grip.setAttribute('aria-hidden', 'true');
        this.append(grip);
      } else if (!this.grip) existing?.remove();
    }
  }
}

/**
 * @category Layout
 * @description Panels side by side (or stacked) with handles between them that drag their sizes
 * (ATUI's `at-resizable-group`). Its children alternate `<pf-resizable-panel>` and
 * `<pf-resizable-handle>`, panel first and last; a handle drags the two panels beside it. Panels
 * added or removed later are picked up; one that returns with the same `id` keeps its size.
 * @slot - Alternating `<pf-resizable-panel>` and `<pf-resizable-handle>` elements.
 * @prop direction - `horizontal` (default: side by side) or `vertical` (stacked).
 * @prop storage-key - Sizes are kept in localStorage under this key and restored on load.
 * @event pf-resize - Any panel's size or collapsed state changed; `detail.panels` in order. Doesn't bubble.
 * @event pf-collapse - A panel collapsed or expanded; `detail.id` and `detail.collapsed`. Doesn't bubble.
 */
export class PfResizable extends PfEnhancer {
  static override properties = {
    direction: { type: String, reflect: true },
    storageKey: { type: String, attribute: 'storage-key' },
  };
  declare direction: ResizeDirection;
  declare storageKey: string | undefined;

  #controller: ResizeController | undefined;
  #observer: MutationObserver | undefined;
  #registered = new Set<string>();
  #reported = new Map<string, { size: number | null; collapsed: boolean }>();
  #drag: { handle: HTMLElement; pointer: number } | null = null;
  #ready = false;

  constructor() {
    super();
    this.direction = 'horizontal';
  }

  get panels(): PfResizablePanel[] {
    return [...this.children].filter((el): el is PfResizablePanel => el.localName === PANEL);
  }

  get handles(): PfResizableHandle[] {
    return [...this.children].filter((el): el is PfResizableHandle => el.localName === HANDLE);
  }

  /** Every panel's size (percent, null while unsized) and state, in order. */
  get sizes(): ResizablePanelEntry[] {
    const controller = this.#controller;
    if (!controller) return [];
    return this.panels.map((p) => controller.entry(p.id)).filter((e): e is ResizablePanelEntry => !!e);
  }

  /** Collapses a collapsible panel; its space goes to the panel after it (or before, for the last). */
  collapse(id: string): void {
    this.#controller?.collapse(id, this.#neighbour(id));
  }

  /** Expands a collapsed panel, taking the space back from the same neighbour. */
  expand(id: string): void {
    this.#controller?.expand(id, this.#neighbour(id));
  }

  /** @internal Whether a panel is registered with the group yet. */
  has(panel: HTMLElement): boolean {
    return this.#registered.has(panel.id);
  }

  /** @internal A panel's settings changed: registers it again, keeping its size. */
  refresh(panel: PfResizablePanel): void {
    if (!this.#registered.has(panel.id)) return;
    this.#registered.delete(panel.id);
    this.#controller?.unregister(panel.id);
    this.#sync();
  }

  #neighbour(id: string): string | undefined {
    const panels = this.panels;
    const i = panels.findIndex((p) => p.id === id);
    return i < 0 ? undefined : (panels[i + 1] ?? panels[i - 1])?.id;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('dblclick', this.#onDoubleClick);
    if (this.hasUpdated) this.#start();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('dblclick', this.#onDoubleClick);
    this.#observer?.disconnect();
    this.#endDrag();
  }

  protected override firstUpdated(): void {
    this.#start();
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has('direction')) this.#syncHandles();
    // A key set or changed after the first render reads the sizes kept under it.
    if (this.#ready && changed.has('storageKey')) this.#start(true);
    this.#ready = true;
  }

  /** Registers the panels (again, after a reconnect or a new storage key) and watches for more. */
  #start(fresh = false): void {
    if (!this.#controller || fresh) {
      this.#controller = new ResizeController({ storageKey: this.storageKey, onChange: this.#onChange });
      this.#registered.clear();
      this.#reported.clear();
    }
    this.#sync();
    this.#observer ??= new MutationObserver(() => this.#sync());
    this.#observer.observe(this, { childList: true });
  }

  /** Registers panels that have arrived and lets go of ones that have left. */
  #sync(): void {
    const controller = this.#controller;
    if (!controller) return;
    const panels = this.panels;
    const ids = new Set<string>();
    for (const panel of panels) {
      if (!panel.id) panel.id = `pf-resizable-panel-${++generated}`;
      ids.add(panel.id);
      if (this.#registered.has(panel.id)) continue;
      this.#registered.add(panel.id);
      // Read from the attributes too, in case the panel element hasn't upgraded yet.
      controller.register(panel.id, {
        defaultSize: panel.defaultSize ?? number(panel.getAttribute('default-size')),
        minSize: panel.minSize ?? number(panel.getAttribute('min-size')),
        maxSize: panel.maxSize ?? number(panel.getAttribute('max-size')),
        collapsible: panel.hasAttribute('collapsible'),
        collapsedSize: panel.collapsedSize ?? number(panel.getAttribute('collapsed-size')),
      });
    }
    for (const id of [...this.#registered]) {
      if (ids.has(id)) continue;
      this.#registered.delete(id);
      this.#reported.delete(id);
      controller.unregister(id);
    }
    this.#warnIfMisaligned();
    this.#syncHandles();
  }

  #onChange = (): void => {
    const controller = this.#controller;
    if (!controller) return;
    for (const panel of this.panels) {
      const state = controller.get(panel.id);
      if (!state) continue;
      // Shrinkable, so the handles' own width comes out of the panels rather than overflowing.
      panel.style.flex = state.size === null ? '' : `0 1 ${state.size}%`;
      panel.toggleAttribute('data-collapsed', state.collapsed);
      const was = this.#reported.get(panel.id);
      this.#reported.set(panel.id, { size: state.size, collapsed: state.collapsed });
      if (!was) continue;
      if (was.size !== state.size) panel.dispatchEvent(new CustomEvent('pf-resize', { detail: { size: state.size } }));
      if (was.collapsed !== state.collapsed) {
        panel.dispatchEvent(new CustomEvent('pf-collapse', { detail: { collapsed: state.collapsed } }));
        this.dispatchEvent(new CustomEvent('pf-collapse', { detail: { id: panel.id, collapsed: state.collapsed } }));
      }
    }
    this.#syncHandles();
    this.dispatchEvent(new CustomEvent('pf-resize', { detail: { panels: this.sizes } }));
  };

  /** The panels on either side of a handle: its nearest panel siblings. */
  #pair(handle: HTMLElement): { prev: HTMLElement; next: HTMLElement } | null {
    let prev = handle.previousElementSibling;
    while (prev && prev.localName !== PANEL) prev = prev.previousElementSibling;
    let next = handle.nextElementSibling;
    while (next && next.localName !== PANEL) next = next.nextElementSibling;
    if (!(prev instanceof HTMLElement) || !(next instanceof HTMLElement)) return null;
    if (!this.#controller?.has(prev.id) || !this.#controller.has(next.id)) return null;
    return { prev, next };
  }

  /** A handle's ARIA: a separator between panels side by side is vertical. Its value is the previous panel's size. */
  #syncHandles(): void {
    const orientation = this.direction === 'vertical' ? 'horizontal' : 'vertical';
    for (const handle of this.handles) {
      handle.setAttribute('aria-orientation', orientation);
      const pair = this.#pair(handle);
      if (!pair) continue;
      handle.setAttribute('aria-controls', `${pair.prev.id} ${pair.next.id}`);
      const state = this.#controller!.get(pair.prev.id)!;
      if (state.size === null) handle.removeAttribute('aria-valuenow');
      else handle.setAttribute('aria-valuenow', String(Math.round(state.size)));
      handle.setAttribute('aria-valuemin', String(Math.round(state.collapsible ? state.collapsedSize : state.minSize)));
      handle.setAttribute('aria-valuemax', String(Math.round(state.maxSize)));
    }
  }

  #misalignedWarned = false;

  /** Handles pair by position, so the children must alternate panel, handle, …, panel. */
  #warnIfMisaligned(): void {
    if (this.#misalignedWarned) return;
    const kids = [...this.children].filter((el) => el.localName === PANEL || el.localName === HANDLE);
    const ok = kids.length % 2 === 1 && kids.every((el, i) => el.localName === (i % 2 ? HANDLE : PANEL));
    if (kids.length && !ok) {
      this.#misalignedWarned = true;
      console.warn('pf-resizable: children must alternate <pf-resizable-panel> and <pf-resizable-handle>, starting and ending with a panel.');
    }
  }

  #ownHandle(target: EventTarget | null): HTMLElement | null {
    const handle = target instanceof Element ? target.closest<HTMLElement>(HANDLE) : null;
    return handle?.parentElement === this ? handle : null;
  }

  #position(event: PointerEvent): number {
    return this.direction === 'vertical' ? event.clientY : event.clientX;
  }

  #onPointerDown = (event: PointerEvent): void => {
    const handle = this.#ownHandle(event.target);
    if (!handle || event.button !== 0) return;
    const pair = this.#pair(handle);
    if (!pair || !this.#controller) return;
    event.preventDefault();
    const box = this.getBoundingClientRect();
    this.#controller.beginDrag(pair.prev.id, pair.next.id, this.#position(event), this.direction === 'vertical' ? box.height : box.width);
    this.#drag = { handle, pointer: event.pointerId };
    handle.setAttribute('data-dragging', '');
    handle.focus({ preventScroll: true });
    // The cursor and no text selection on the whole page, even outside the group.
    this.ownerDocument.documentElement.setAttribute('data-pf-resizing', this.direction === 'vertical' ? 'y' : 'x');
    this.ownerDocument.addEventListener('pointermove', this.#onPointerMove);
    this.ownerDocument.addEventListener('pointerup', this.#endDrag);
    this.ownerDocument.addEventListener('pointercancel', this.#endDrag);
  };

  #onPointerMove = (event: PointerEvent): void => {
    if (this.#drag && event.pointerId === this.#drag.pointer) this.#controller?.updateDrag(this.#position(event));
  };

  #endDrag = (): void => {
    this.ownerDocument.removeEventListener('pointermove', this.#onPointerMove);
    this.ownerDocument.removeEventListener('pointerup', this.#endDrag);
    this.ownerDocument.removeEventListener('pointercancel', this.#endDrag);
    if (!this.#drag) return;
    this.#drag.handle.removeAttribute('data-dragging');
    this.#drag = null;
    this.ownerDocument.documentElement.removeAttribute('data-pf-resizing');
    this.#controller?.endDrag();
  };

  #onKey = (event: KeyboardEvent): void => {
    const handle = this.#ownHandle(event.target);
    const controller = this.#controller;
    if (!handle || !controller) return;
    const pair = this.#pair(handle);
    if (!pair) return;
    const step = event.shiftKey ? FINE_STEP : STEP;
    const [grow, shrink] = this.direction === 'vertical' ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft'];
    const { prev, next } = pair;
    if (event.key === grow) controller.nudge(prev.id, next.id, step);
    else if (event.key === shrink) controller.nudge(prev.id, next.id, -step);
    else if (event.key === 'Home') controller.jumpToBound(prev.id, next.id, true);
    else if (event.key === 'End') controller.jumpToBound(prev.id, next.id, false);
    else if (event.key === 'Enter') this.#toggleCollapse(prev.id, next.id);
    else return;
    event.preventDefault();
  };

  /** Enter: the previous panel if it can collapse, else the next. */
  #toggleCollapse(prevId: string, nextId: string): void {
    const controller = this.#controller!;
    const target = [prevId, nextId].map((id) => controller.get(id)!).find((p) => p.collapsible);
    if (!target) return;
    const other = target.id === prevId ? nextId : prevId;
    if (target.collapsed) controller.expand(target.id, other);
    else controller.collapse(target.id, other);
  }

  #onDoubleClick = (event: MouseEvent): void => {
    const handle = this.#ownHandle(event.target);
    const pair = handle && this.#pair(handle);
    if (pair) this.#controller?.resetPair(pair.prev.id, pair.next.id);
  };
}

function number(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

// Panels and handles first, so the group finds them upgraded.
if (!customElements.get(PANEL)) customElements.define(PANEL, PfResizablePanel);
if (!customElements.get(HANDLE)) customElements.define(HANDLE, PfResizableHandle);
if (!customElements.get('pf-resizable')) customElements.define('pf-resizable', PfResizable);

declare global {
  interface HTMLElementTagNameMap {
    'pf-resizable': PfResizable;
    'pf-resizable-panel': PfResizablePanel;
    'pf-resizable-handle': PfResizableHandle;
  }
}
