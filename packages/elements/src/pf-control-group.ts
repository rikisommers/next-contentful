import { css, html } from 'lit';
import { PfComponent } from './component';

type Corner = '--pf-group-ss' | '--pf-group-se' | '--pf-group-es' | '--pf-group-ee';
const CORNERS: readonly Corner[] = ['--pf-group-ss', '--pf-group-se', '--pf-group-es', '--pf-group-ee'];

/** The corners a child squares off: the ones that touch a neighbour. */
export function squaredCorners(index: number, count: number, direction: 'horizontal' | 'vertical'): Corner[] {
  if (count < 2) return [];
  const first = index === 0;
  const last = index === count - 1;
  const out: Corner[] = [];
  if (direction === 'horizontal') {
    if (!first) out.push('--pf-group-ss', '--pf-group-es');
    if (!last) out.push('--pf-group-se', '--pf-group-ee');
  } else {
    if (!first) out.push('--pf-group-ss', '--pf-group-se');
    if (!last) out.push('--pf-group-es', '--pf-group-ee');
  }
  return out;
}

/**
 * @category Layout
 * @description Joins adjacent controls into one bar: buttons, inputs, selects, search fields, menus
 * (their trigger button) and native controls. The touching corners are squared and the borders
 * overlap, so the group reads as one control; the one hovered or focused comes to the front. The
 * library's controls draw their borders in their own shadow roots, so the group sets corner
 * variables on each child (`--pf-group-ss`, `-se`, `-es`, `-ee`) that they read, and buttons draw
 * the inputs' border as an inset ring (`--pf-group-outline`); native controls
 * in it are styled by the group. Give it a name (`label`) when the controls act as one set.
 * @prop direction - `horizontal` (default) or `vertical`.
 * @prop label - Names the group (`role="group"`); without it the group has no role.
 * @slot - The controls. `data-grow` on one makes it take the free space; `data-addon` marks text
 * that labels a side (a unit, a prefix).
 * @csspart group
 */
export class PfControlGroup extends PfComponent {
  static override properties = {
    direction: { type: String, reflect: true },
    label: { type: String },
  };
  declare direction: 'horizontal' | 'vertical';
  declare label: string | undefined;

  /** The children and the corners this element set on each, to undo when they leave. */
  #set = new Map<HTMLElement, Corner[]>();

  static override styles = css`
    :host {
      --pf-group-outline: inset 0 0 0 1px var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      display: inline-flex;
      max-width: 100%;
      vertical-align: middle;
    }
    :host([hidden]) { display: none; }
    .group { align-items: stretch; display: flex; flex: 1; min-width: 0; }
    :host([direction='vertical']) .group { flex-direction: column; }
    ::slotted(*) { position: relative; }
    ::slotted(:hover) { z-index: 1; }
    ::slotted(:focus-within), ::slotted(:focus-visible) { z-index: 2; }
    :host(:not([direction='vertical'])) ::slotted(:not(:first-child)) { margin-inline-start: -1px; }
    :host([direction='vertical']) ::slotted(:not(:first-child)) { margin-block-start: -1px; }
    ::slotted([data-grow]) { flex: 1; min-width: 0; }
    /* Native controls: the look of the library's inputs and buttons. */
    ::slotted(:is(input, select, button, a, [data-addon])) {
      align-items: center;
      background: var(--pf-field-bg, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      border-start-start-radius: var(--pf-group-ss, var(--token-input-radius, 0.375rem));
      border-start-end-radius: var(--pf-group-se, var(--token-input-radius, 0.375rem));
      border-end-start-radius: var(--pf-group-es, var(--token-input-radius, 0.375rem));
      border-end-end-radius: var(--pf-group-ee, var(--token-input-radius, 0.375rem));
      box-sizing: border-box;
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: inline-flex;
      font: inherit;
      font-size: 0.875rem;
      min-width: 0;
      padding: 0.375rem 0.75rem;
      text-decoration: none;
    }
    ::slotted(:is(button, a)) { cursor: pointer; }
    ::slotted(:is(button, a):hover) {
      background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 14%, var(--token-surface-background, var(--body-background-color, transparent)));
    }
    ::slotted(:is(button, a)[aria-pressed='true']) {
      background: var(--token-state-active-accent, var(--accent-pri, #111));
      color: var(--token-color-brand-primary-foreground, var(--text-on-accent, var(--token-text-inv, var(--text-color-inv, #fff))));
    }
    ::slotted(:is(input, select, button, a):focus-visible) {
      outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor));
      outline-offset: -1px;
    }
    ::slotted([data-addon]) { color: var(--token-text-muted, var(--subtext-color, inherit)); cursor: default; }
  `;

  constructor() {
    super();
    this.direction = 'horizontal';
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#apply([]);
  }

  protected override updated(): void {
    if (this.label) {
      this.setAttribute('role', 'group');
      this.setAttribute('aria-label', this.label);
    } else if (this.getAttribute('role') === 'group' && this.hasAttribute('aria-label')) {
      this.removeAttribute('role');
      this.removeAttribute('aria-label');
    }
    this.#layout();
  }

  /** The visible children, in order. */
  #children(): HTMLElement[] {
    const slot = this.renderRoot.querySelector('slot');
    return (slot?.assignedElements() ?? []).filter((el): el is HTMLElement => el instanceof HTMLElement && !el.hidden);
  }

  #layout = (): void => this.#apply(this.#children());

  #apply(children: HTMLElement[]): void {
    const next = new Map<HTMLElement, Corner[]>();
    children.forEach((el, i) => next.set(el, squaredCorners(i, children.length, this.direction)));
    for (const [el, corners] of this.#set) {
      const keep = next.get(el) ?? [];
      for (const c of corners) if (!keep.includes(c)) el.style.removeProperty(c);
    }
    for (const [el, corners] of next) {
      for (const c of CORNERS) if (!corners.includes(c) && this.#set.get(el)?.includes(c)) el.style.removeProperty(c);
      for (const c of corners) el.style.setProperty(c, '0');
    }
    this.#set = next;
  }

  protected override render() {
    return html`<div class="group" part="group"><slot @slotchange=${this.#layout}></slot></div>`;
  }
}

if (!customElements.get('pf-control-group')) customElements.define('pf-control-group', PfControlGroup);

declare global {
  interface HTMLElementTagNameMap {
    'pf-control-group': PfControlGroup;
  }
}
