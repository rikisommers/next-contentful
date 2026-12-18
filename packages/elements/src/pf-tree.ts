import { css, html, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { PfComponent } from './component';
import { placePanel, safeMatches } from './place';
import { cascade, checkState, indexTree, readTree, visibleIds, type TreeEntry, type TreeNode } from './tree-data';

export type TreeSelection = 'none' | 'single' | 'multiple';

/**
 * @category Navigation
 * @description A tree, self-contained: nodes that open and close, with one chosen node, cascading
 * checkboxes (`selection="multiple"`) or links. The page writes nested `<ul>`s as its content, so the
 * tree is in the server HTML; the element reads them (and watches for changes) and renders its own
 * `role="tree"` in shadow DOM. Or set `items` from script.
 *
 * Keyboard (one Tab stop): Down and Up move through the visible nodes; Right opens a node, then
 * moves to its first child; Left closes it, then moves to its parent; Home and End jump; `*` opens
 * the node's siblings; typing a letter moves to the next node starting with it; Enter and Space
 * choose (or check) the node, Enter follows a link.
 * @slot - A `<ul>` (or `<ol>`): each `<li>` a node (its text the label; `data-value`, `data-expanded`,
 * `data-selected`, `data-disabled`, `title` (a tooltip); an `<a href>` makes it a link), its own `<ul>` the children. Not rendered.
 * @slot header - Shown above the tree (a heading, a filter field).
 * @prop size - `sm`, `md` (default) or `lg`: the rows' height and text size.
 * @prop items - The nodes (`TreeNode[]`). Read from the lists; set it to replace them.
 * @prop label - Names the tree (`aria-label`).
 * @prop selection - `single` (default), `multiple` (checkboxes that cascade) or `none` (navigation only).
 * @prop value - The chosen node's value (`single`). `values` - every checked node's value (`multiple`).
 * @event pf-change - The choice changed: `{ value, values }`. Bubbles.
 * @event pf-expand - A node opened or closed: `{ value, expanded }`. Bubbles.
 * @csspart tree, item, toggle, checkbox, label, tooltip
 */
export class PfTree extends PfComponent {
  static override properties = {
    label: { type: String },
    selection: { type: String, reflect: true },
    size: { type: String, reflect: true },
    _tip: { state: true },
    _expanded: { state: true },
    _chosen: { state: true },
    _focus: { state: true },
  };
  declare label: string | undefined;
  declare selection: TreeSelection;
  declare size: 'sm' | 'md' | 'lg';
  /** The node whose tooltip is showing. */
  declare _tip: string | null;
  /** Ids of the open nodes. */
  declare _expanded: Set<string>;
  /** Ids of the chosen (single) or checked (multiple) nodes. */
  declare _chosen: Set<string>;
  /** The id of the node with the Tab stop. */
  declare _focus: string | null;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; font-size: 0.875rem; }
    [role='tree'] { display: flex; flex-direction: column; gap: 1px; outline: none; }
    .item {
      align-items: center;
      border-radius: 0.375rem;
      cursor: pointer;
      display: flex;
      gap: 0.375rem;
      min-height: 2rem;
      padding: 0.125rem 0.5rem 0.125rem calc(0.25rem + (var(--level) - 1) * 1.25rem);
      user-select: none;
    }
    .item:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent); }
    .item:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
    .item[aria-selected='true'] {
      background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 15%, transparent);
      font-weight: 600;
    }
    .item[aria-disabled='true'] { cursor: not-allowed; opacity: 0.5; }
    .toggle {
      align-items: center;
      border-radius: 0.25rem;
      display: inline-flex;
      flex: none;
      height: 1.25rem;
      justify-content: center;
      width: 1.25rem;
    }
    .toggle svg { height: 0.875rem; transition: rotate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out); width: 0.875rem; }
    .item[aria-expanded='true'] .toggle svg { rotate: 90deg; }
    .toggle:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 10%, transparent); }
    .box {
      align-items: center;
      border: 1.5px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 45%, transparent);
      border-radius: 0.25rem;
      color: var(--token-color-brand-primary-foreground, var(--text-on-accent, #fff));
      display: inline-flex;
      flex: none;
      height: 1rem;
      justify-content: center;
      width: 1rem;
    }
    .item[aria-checked='true'] .box, .item[aria-checked='mixed'] .box { background: var(--token-state-active-accent, var(--accent-pri, currentColor)); border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .box svg { height: 0.75rem; width: 0.75rem; }
    .label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    a { color: inherit; text-decoration: none; }
    .item:hover a { text-decoration: underline; }
    :host([size='sm']) { font-size: 0.8125rem; }
    :host([size='sm']) .item { min-height: 1.5rem; }
    :host([size='lg']) { font-size: 1rem; }
    :host([size='lg']) .item { min-height: 2.5rem; }
    .tip {
      inset: auto;
      margin: 0;
      max-width: min(var(--pf-tooltip-max-width, 200px), calc(100vw - 2rem));
      padding: 0.125rem 0.375rem;
      border: 0;
      border-radius: 0.375rem;
      background: var(--pf-tooltip-bg, color-mix(in srgb, var(--text-color, #111) 90%, transparent));
      color: var(--pf-tooltip-fg, var(--body-background-color, #fff));
      font: inherit;
      font-size: 0.75rem;
      line-height: 1.25;
      pointer-events: none;
    }
    @media (prefers-reduced-motion: reduce) { .toggle svg { transition: none; } }
  `;

  #observer: MutationObserver | null = null;
  #fromScript = false;
  #items: TreeNode[] = [];
  #entries = new Map<string, TreeEntry>();
  #typed = '';
  #typedAt = 0;

  constructor() {
    super();
    this.selection = 'single';
    this.size = 'md';
    this._tip = null;
    this._expanded = new Set();
    this._chosen = new Set();
    this._focus = null;
  }

  /** The nodes. Setting them from script stops the element reading the page's lists. */
  get items(): TreeNode[] {
    return this.#items;
  }
  set items(items: TreeNode[]) {
    this.#fromScript = true;
    this.#setItems(items);
  }

  #setItems(items: TreeNode[]): void {
    const old = this.#items;
    const before = this.#entries;
    this.#items = items;
    this.#entries = indexTree(items);
    // Keep what was open and chosen where the same node (same id and value) is still there; take the rest from the data.
    const same = (id: string) => before.get(id)?.node.value === this.#entries.get(id)?.node.value;
    const expanded = new Set<string>();
    const chosen = new Set<string>();
    for (const [id, entry] of this.#entries) {
      if (before.has(id) && same(id) ? this._expanded.has(id) : entry.node.expanded) expanded.add(id);
      if (before.has(id) && same(id) ? this._chosen.has(id) : entry.node.selected) chosen.add(id);
    }
    this._expanded = expanded;
    let next = chosen;
    if (this.selection === 'single') next = new Set([...chosen].slice(-1));
    else if (this.selection === 'multiple') for (const id of chosen) next = cascade(this.#entries, next, id, true);
    this._chosen = next;
    if (this._focus && !this.#entries.has(this._focus)) this._focus = null;
    this.requestUpdate('items', old);
  }

  /** The chosen node's value (single selection). Setting it chooses the first node with that value. */
  get value(): string {
    const id = [...this._chosen][0];
    return id ? (this.#entries.get(id)?.node.value ?? '') : '';
  }
  set value(value: string) {
    const id = [...this.#entries.values()].find((e) => e.node.value === value)?.id;
    this._chosen = id ? new Set([id]) : new Set();
    if (id) this.#reveal(id);
  }

  /** The values of the checked nodes (multiple) or the chosen one, in tree order. */
  get values(): string[] {
    return [...this.#entries.keys()].filter((id) => this._chosen.has(id)).map((id) => this.#entries.get(id)!.node.value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #read(): void {
    if (this.#fromScript) return;
    const list = this.querySelector(':scope > ul, :scope > ol');
    if (list) this.#setItems(readTree(list));
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('selection') && changed.get('selection') !== undefined) this._chosen = new Set();
  }

  /** Opens every ancestor so the node shows. */
  #reveal(id: string): void {
    const expanded = new Set(this._expanded);
    let parent = this.#entries.get(id)?.parent ?? null;
    while (parent !== null) {
      expanded.add(parent);
      parent = this.#entries.get(parent)!.parent;
    }
    this._expanded = expanded;
  }

  /** Opens or closes every node (`expandAll()`, `collapseAll()`). */
  expandAll(): void {
    this._expanded = new Set([...this.#entries.values()].filter((e) => e.children.length).map((e) => e.id));
  }
  collapseAll(): void {
    this._expanded = new Set();
    if (this._focus && this.#entries.get(this._focus)!.parent !== null) this._focus = this._focus.split('-')[0];
  }

  #emit(type: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
  }

  #setExpanded(id: string, open: boolean): void {
    const entry = this.#entries.get(id);
    if (!entry?.children.length || this._expanded.has(id) === open) return;
    const expanded = new Set(this._expanded);
    if (open) expanded.add(id);
    else expanded.delete(id);
    this._expanded = expanded;
    this.#emit('pf-expand', { value: entry.node.value, expanded: open });
  }

  /** Chooses (single) or checks and unchecks (multiple) a node; follows it if it's a link. */
  #activate(id: string, follow: boolean): void {
    const entry = this.#entries.get(id);
    if (!entry || entry.node.disabled) return;
    if (this.selection === 'single') {
      if (!this._chosen.has(id)) {
        this._chosen = new Set([id]);
        this.#changed();
      }
    } else if (this.selection === 'multiple') {
      this._chosen = cascade(this.#entries, this._chosen, id, checkState(this.#entries, this._chosen, id) !== 'true');
      this.#changed();
    }
    if (follow && entry.node.href) this.renderRoot.querySelector<HTMLAnchorElement>(`[data-id="${id}"] a`)?.click();
  }

  #changed(): void {
    this.#emit('pf-change', { value: this.value, values: this.values });
  }

  #moveTo(id: string | undefined): void {
    if (!id) return;
    this._focus = id;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus());
  }

  #onKeydown = (event: KeyboardEvent): void => {
    const shown = visibleIds(this.#entries, this._expanded);
    const current = this._focus && shown.includes(this._focus) ? this._focus : shown[0];
    if (!current) return;
    const entry = this.#entries.get(current)!;
    const at = shown.indexOf(current);
    let handled = true;
    switch (event.key) {
      case 'ArrowDown':
        this.#moveTo(shown[Math.min(shown.length - 1, at + 1)]);
        break;
      case 'ArrowUp':
        this.#moveTo(shown[Math.max(0, at - 1)]);
        break;
      case 'Home':
        this.#moveTo(shown[0]);
        break;
      case 'End':
        this.#moveTo(shown[shown.length - 1]);
        break;
      case 'ArrowRight':
        if (entry.children.length) {
          if (!this._expanded.has(current)) this.#setExpanded(current, true);
          else this.#moveTo(entry.children[0]);
        }
        break;
      case 'ArrowLeft':
        if (entry.children.length && this._expanded.has(current)) this.#setExpanded(current, false);
        else if (entry.parent !== null) this.#moveTo(entry.parent);
        break;
      case 'Enter':
        this.#activate(current, true);
        break;
      case ' ':
        this.#activate(current, false);
        break;
      case '*': {
        const siblings = entry.parent === null
          ? [...this.#entries.values()].filter((e) => e.parent === null).map((e) => e.id)
          : this.#entries.get(entry.parent)!.children;
        for (const id of siblings) this.#setExpanded(id, true);
        break;
      }
      default:
        handled = this.#typeahead(event, shown, at);
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** Moves to the next shown node whose label starts with what's typed. */
  #typeahead(event: KeyboardEvent, shown: string[], at: number): boolean {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || !/\S/.test(event.key)) return false;
    const now = Date.now();
    this.#typed = now - this.#typedAt < 500 ? this.#typed + event.key.toLowerCase() : event.key.toLowerCase();
    this.#typedAt = now;
    const start = this.#typed.length > 1 ? at : at + 1;
    for (let i = 0; i < shown.length; i++) {
      const id = shown[(start + i) % shown.length];
      if (this.#entries.get(id)!.node.label.toLowerCase().startsWith(this.#typed)) {
        this.#moveTo(id);
        break;
      }
    }
    return true;
  }

  #onClick(event: MouseEvent, id: string): void {
    const target = event.composedPath()[0] as Element;
    this._focus = id;
    if (target.closest?.('.toggle')) {
      this.#setExpanded(id, !this._expanded.has(id));
      return;
    }
    // A link follows itself; the click still chooses the node.
    this.#activate(id, false);
    if (!target.closest?.('a') && this.selection === 'none') this.#setExpanded(id, !this._expanded.has(id));
  }

  /** Shows the node's tooltip beside its row (on hover, or keyboard focus), or hides it. */
  #showTip(id: string | null): void {
    this._tip = id && this.#entries.get(id)?.node.tooltip ? id : null;
  }

  protected override updated(): void {
    const tip = this.renderRoot.querySelector<HTMLElement>('.tip');
    if (!tip) return;
    const row = this._tip ? this.renderRoot.querySelector<HTMLElement>(`.item[data-id="${CSS.escape(this._tip)}"]`) : null;
    if (row) {
      if (!safeMatches(tip, ':popover-open')) tip.showPopover?.();
      placePanel(row, tip, 'right', 'center', 8);
    } else if (safeMatches(tip, ':popover-open')) tip.hidePopover?.();
  }

  protected override render() {
    const shown = visibleIds(this.#entries, this._expanded);
    const focus = this._focus && shown.includes(this._focus) ? this._focus : (shown.find((id) => this._chosen.has(id)) ?? shown[0]);
    const multiple = this.selection === 'multiple';
    const tipNode = this._tip ? this.#entries.get(this._tip)?.node : undefined;
    return html`<slot name="header"></slot><div role="tree" part="tree" aria-label=${this.label || nothing} aria-multiselectable=${multiple ? 'true' : nothing}
      @keydown=${this.#onKeydown}>
      ${repeat(shown, (id) => id, (id) => {
        const { node, level, position, siblings, children } = this.#entries.get(id)!;
        const parent = children.length > 0;
        const checked = multiple ? checkState(this.#entries, this._chosen, id) : null;
        return html`<div class="item" part="item" role="treeitem" data-id=${id} style="--level:${level}"
          tabindex=${id === focus ? '0' : '-1'}
          aria-level=${level} aria-setsize=${siblings} aria-posinset=${position}
          aria-expanded=${parent ? String(this._expanded.has(id)) : nothing}
          aria-selected=${this.selection === 'single' ? String(this._chosen.has(id)) : nothing}
          aria-checked=${checked ?? nothing}
          aria-disabled=${node.disabled ? 'true' : nothing}
          aria-description=${node.tooltip || nothing}
          @click=${(e: MouseEvent) => this.#onClick(e, id)}
          @pointerenter=${(e: PointerEvent) => { if (e.pointerType === 'mouse') this.#showTip(id); }}
          @pointerleave=${() => { if (this._tip === id) this.#showTip(null); }}
          @focus=${(e: FocusEvent) => { this._focus = id; if (safeMatches(e.target as Element, ':focus-visible')) this.#showTip(id); }}
          @blur=${() => { if (this._tip === id) this.#showTip(null); }}>
          <span class="toggle" part="toggle" aria-hidden="true">${parent
            ? html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m6 4 4 4-4 4"/></svg>`
            : nothing}</span>
          ${multiple
            ? html`<span class="box" part="checkbox" aria-hidden="true">${checked === 'true'
                ? html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>`
                : checked === 'mixed'
                  ? html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M4 8h8"/></svg>`
                  : nothing}</span>`
            : nothing}
          <span class="label" part="label">${node.href ? html`<a href=${node.href} tabindex="-1">${node.label}</a>` : node.label}</span>
        </div>`;
      })}
    </div><div class="tip" part="tooltip" popover="hint" role="tooltip" aria-hidden="true"
      @toggle=${(e: ToggleEvent) => { if (e.newState === 'closed') this._tip = null; }}>${tipNode?.tooltip ?? ''}</div>`;
  }
}

if (!customElements.get('pf-tree')) customElements.define('pf-tree', PfTree);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tree': PfTree;
  }
}

