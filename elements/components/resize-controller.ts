/**
 * The size math for panels that share one axis (ATUI's `ResizeController`): drags, key nudges,
 * collapsing, and sizes remembered in localStorage. Sizes are percentages of the group. No DOM
 * and no Lit, so it is unit-tested on its own and safe to import anywhere; `pf-resizable` drives it.
 * @module elements/components/resize-controller
 */

export type ResizeDirection = 'horizontal' | 'vertical';

export interface ResizablePanelState {
  id: string;
  /** Percentage of the group, or null while the panel has no size and takes the space left over. */
  size: number | null;
  /** The size it was registered with, restored by `resetPair`. */
  defaultSize: number | null;
  minSize: number;
  maxSize: number;
  collapsible: boolean;
  collapsedSize: number;
  collapsed: boolean;
  /** The size before it collapsed, restored by `expand`. */
  preCollapseSize: number | null;
}

/** One panel in a `pf-resize` event. */
export interface ResizablePanelEntry {
  id: string;
  size: number | null;
  collapsed: boolean;
  collapsible: boolean;
  minSize: number;
  maxSize: number;
}

export interface ResizablePanelConfig {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
}

export interface ResizeControllerOptions {
  storageKey?: string;
  /** Called after every change, to restyle the panels and report the sizes. */
  onChange: () => void;
}

const DEFAULT_MIN = 10;
const DEFAULT_MAX = 100;
/** How near its minimum (in percentage points) a collapsible panel snaps shut, and how far past collapsed it reopens. */
const SNAP = 2;

type Left = Pick<ResizablePanelState, 'size' | 'collapsed' | 'preCollapseSize'>;

interface Drag {
  prevId: string;
  nextId: string;
  start: number;
  prevSize: number;
  nextSize: number;
  /** The group's length along the axis, in px, when the drag began. */
  groupPx: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export class ResizeController {
  #storageKey: string | undefined;
  #onChange: () => void;
  #panels = new Map<string, ResizablePanelState>();
  #saved: Record<string, number> | null;
  /** Panels that left, so one that comes back (a framework re-creating it) resumes its size. */
  #left = new Map<string, Left>();
  #drag: Drag | null = null;

  constructor(options: ResizeControllerOptions) {
    this.#storageKey = options.storageKey;
    this.#onChange = options.onChange;
    this.#saved = this.#load();
  }

  get dragging(): boolean {
    return this.#drag !== null;
  }

  has(id: string): boolean {
    return this.#panels.has(id);
  }

  get(id: string): ResizablePanelState | undefined {
    return this.#panels.get(id);
  }

  entry(id: string): ResizablePanelEntry | undefined {
    const p = this.#panels.get(id);
    return p && { id, size: p.size, collapsed: p.collapsed, collapsible: p.collapsible, minSize: p.minSize, maxSize: p.maxSize };
  }

  register(id: string, config: ResizablePanelConfig): void {
    const minSize = config.minSize ?? DEFAULT_MIN;
    const maxSize = config.maxSize ?? DEFAULT_MAX;
    const collapsedSize = config.collapsedSize ?? 0;
    const collapsible = config.collapsible ?? false;
    const saved = this.#saved?.[id];
    const resumed = this.#left.get(id);
    this.#left.delete(id);
    const collapsed = resumed ? !!resumed.collapsed && collapsible : saved !== undefined && collapsible && saved <= collapsedSize;
    const raw = resumed ? resumed.size : (saved ?? config.defaultSize ?? null);
    // A remembered size can lie outside bounds that have changed since; a collapsed one stays collapsed.
    const size = collapsed ? collapsedSize : raw !== null ? clamp(raw, minSize, maxSize) : raw;
    this.#panels.set(id, {
      id,
      size,
      defaultSize: config.defaultSize ?? null,
      minSize,
      maxSize,
      collapsible,
      collapsedSize,
      collapsed,
      preCollapseSize: collapsed && resumed ? resumed.preCollapseSize : null,
    });
    this.#onChange();
  }

  unregister(id: string): void {
    const p = this.#panels.get(id);
    if (!p) return;
    this.#left.set(id, { size: p.size, collapsed: p.collapsed, preCollapseSize: p.preCollapseSize });
    this.#panels.delete(id);
    this.#onChange();
  }

  /**
   * Collapses a collapsible panel. The space it frees goes to `neighbourId` (the panel beside it),
   * so the sizes still fill the group; ATUI leaves it empty when the neighbour has a size.
   */
  collapse(id: string, neighbourId?: string): void {
    const p = this.#panels.get(id);
    if (!p || !p.collapsible || p.collapsed) return;
    const from = p.size ?? this.#leftover();
    p.preCollapseSize = from;
    p.size = p.collapsedSize;
    p.collapsed = true;
    this.#give(neighbourId, from - p.collapsedSize);
    this.#changed();
  }

  /**
   * Back to the size it had before collapsing, else its default, else its minimum, taking the
   * space from `neighbourId` as far as that panel's minimum allows.
   */
  expand(id: string, neighbourId?: string): void {
    const p = this.#panels.get(id);
    if (!p || !p.collapsed) return;
    const want = (p.preCollapseSize ?? p.defaultSize ?? p.minSize) - p.collapsedSize;
    const n = neighbourId === undefined ? undefined : this.#panels.get(neighbourId);
    const spare = n && n.size !== null ? Math.max(0, n.size - (n.collapsed ? n.collapsedSize : n.minSize)) : want;
    const gained = Math.max(p.minSize - p.collapsedSize, Math.min(want, spare));
    p.size = p.collapsedSize + gained;
    p.collapsed = false;
    p.preCollapseSize = null;
    this.#give(neighbourId, -gained);
    this.#changed();
  }

  /** Adds `delta` to a sized neighbour (an unsized one already takes what is left). */
  #give(id: string | undefined, delta: number): void {
    const n = id === undefined ? undefined : this.#panels.get(id);
    if (n && n.size !== null) n.size = Math.max(0, n.size + delta);
  }

  /** Both panels beside a handle back to their default sizes, where they have one. */
  resetPair(prevId: string, nextId: string): void {
    for (const p of [this.#panels.get(prevId), this.#panels.get(nextId)]) {
      if (p && p.defaultSize !== null) {
        p.size = p.defaultSize;
        p.collapsed = false;
        p.preCollapseSize = null;
      }
    }
    this.#changed();
  }

  beginDrag(prevId: string, nextId: string, start: number, groupPx: number): void {
    const prev = this.#panels.get(prevId);
    const next = this.#panels.get(nextId);
    if (!prev || !next || groupPx <= 0) return;
    // A panel with no size takes its current share as one on the first drag.
    const prevSize = prev.size ?? this.#leftover();
    const nextSize = next.size ?? this.#leftover();
    prev.size = prevSize;
    next.size = nextSize;
    this.#drag = { prevId, nextId, start, prevSize, nextSize, groupPx };
  }

  updateDrag(position: number): void {
    const d = this.#drag;
    if (!d) return;
    const delta = ((position - d.start) / d.groupPx) * 100;
    this.#apply(d.prevId, d.nextId, d.prevSize + delta, d.prevSize + d.nextSize);
  }

  endDrag(): void {
    if (!this.#drag) return;
    this.#drag = null;
    this.#save();
  }

  /** Moves `delta` percentage points from the next panel to the previous one (negative shrinks it). */
  nudge(prevId: string, nextId: string, delta: number): void {
    const pair = this.#pair(prevId, nextId);
    if (!pair) return;
    this.#apply(prevId, nextId, pair.prevSize + delta, pair.prevSize + pair.nextSize);
    this.#save();
  }

  /** The previous panel to its smallest (collapsed, if it can) or largest size. */
  jumpToBound(prevId: string, nextId: string, toStart: boolean): void {
    const pair = this.#pair(prevId, nextId);
    if (!pair) return;
    const { prev, next, prevSize, nextSize } = pair;
    const total = prevSize + nextSize;
    const target = toStart ? (prev.collapsible ? prev.collapsedSize : prev.minSize) : Math.min(prev.maxSize, total - next.minSize);
    this.#apply(prevId, nextId, target, total);
    this.#save();
  }

  #pair(prevId: string, nextId: string) {
    const prev = this.#panels.get(prevId);
    const next = this.#panels.get(nextId);
    if (!prev || !next) return null;
    return { prev, next, prevSize: prev.size ?? this.#leftover(), nextSize: next.size ?? this.#leftover() };
  }

  /** The share each unsized panel has of what the sized ones leave. */
  #leftover(): number {
    let sized = 0;
    let unsized = 0;
    for (const p of this.#panels.values()) {
      if (p.size === null) unsized++;
      else sized += p.size;
    }
    return unsized ? Math.max(0, 100 - sized) / unsized : 0;
  }

  #apply(prevId: string, nextId: string, rawPrev: number, total: number): void {
    const prev = this.#panels.get(prevId)!;
    const next = this.#panels.get(nextId)!;
    let prevSize = this.#snap(prev, rawPrev);
    const nextSize = this.#snap(next, total - prevSize);
    prevSize = total - nextSize;
    const prevLow = prev.collapsed ? prev.collapsedSize : prev.minSize;
    const nextLow = next.collapsed ? next.collapsedSize : next.minSize;
    // Both panels' bounds as one range for the previous panel, so neither ends outside its own.
    const low = Math.max(prevLow, total - next.maxSize);
    const high = Math.min(prev.maxSize, total - nextLow);
    prevSize = low <= high ? clamp(prevSize, low, high) : prevLow;
    const changed = prev.size !== prevSize || next.size !== total - prevSize;
    prev.size = prevSize;
    next.size = total - prevSize;
    if (changed) this.#onChange();
  }

  /** A collapsible panel snaps shut near its minimum, and reopens at its minimum once pulled past collapsed. */
  #snap(p: ResizablePanelState, size: number): number {
    if (!p.collapsible) return size;
    if (!p.collapsed && size <= p.minSize + SNAP) {
      p.preCollapseSize = p.size;
      p.collapsed = true;
      return p.collapsedSize;
    }
    if (p.collapsed && size > p.collapsedSize + SNAP) {
      p.collapsed = false;
      p.preCollapseSize = null;
      return p.minSize;
    }
    return p.collapsed ? p.collapsedSize : size;
  }

  #changed(): void {
    this.#onChange();
    this.#save();
  }

  #save(): void {
    if (!this.#storageKey) return;
    const sizes: Record<string, number> = {};
    for (const [id, p] of this.#panels) if (p.size !== null) sizes[id] = p.size;
    try {
      localStorage.setItem(this.#storageKey, JSON.stringify(sizes));
    } catch {
      // No storage (private browsing, quota): resizing still works, it just isn't remembered.
    }
  }

  #load(): Record<string, number> | null {
    if (!this.#storageKey) return null;
    try {
      const raw = localStorage.getItem(this.#storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : null;
    } catch {
      return null;
    }
  }
}
