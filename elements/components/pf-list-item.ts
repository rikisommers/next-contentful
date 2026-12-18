import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

export type PfListItemSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * @category Layout
 * @description A row of a list of things with details: a title (with a prefix, a subtitle and an
 * icon) on the left, its content (a value, badges, actions) on the right. The title takes at most
 * 60% and is cut with an ellipsis; hovering a cut title shows it whole. It is a list item only
 * inside a list (`role="list"`, `ul` or `ol`), so put a set of rows in `<div role="list">`.
 * `selectable` makes the row focusable with a hover state, and Enter or Space clicks it (outside a
 * list it is then a button).
 * @prop itemTitle - The title (`item-title`).
 * @prop itemPrefix - A short label before the title (`item-prefix`).
 * @prop subtitle - A line below the title.
 * @prop content - Text on the right, after the default slot.
 * @prop size - `xs`, `sm` (default), `md` or `lg`: the row's height and text size.
 * @prop selectable - Focusable, a hover state; Enter and Space click it.
 * @slot icon - An icon before the title.
 * @slot title - After the title text, on its row.
 * @slot - On the right, before `content`.
 * @csspart item, details, prefix, title, subtitle, content
 * @cssprop --pf-list-item-border - The rule below the row.
 */
export class PfListItem extends PfComponent {
  static override properties = {
    itemTitle: { type: String, attribute: 'item-title' },
    itemPrefix: { type: String, attribute: 'item-prefix' },
    subtitle: { type: String },
    content: { type: String },
    size: { type: String, reflect: true },
    selectable: { type: Boolean, reflect: true },
  };
  declare itemTitle: string | undefined;
  declare itemPrefix: string | undefined;
  declare subtitle: string | undefined;
  declare content: string | undefined;
  declare size: PfListItemSize;
  declare selectable: boolean;

  static override styles = css`
    :host {
      border-bottom: 1px solid var(--pf-list-item-border, var(--token-border-muted, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent)));
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: block;
      font-size: 0.875rem;
    }
    :host([hidden]) { display: none; }
    :host(:last-child) { border-bottom: 0; }
    .item { align-items: center; box-sizing: border-box; display: flex; gap: 0.75rem; min-height: 2rem; padding-block: 0.25rem; }
    :host([size='xs']) .item { min-height: 1rem; }
    :host([size='md']) .item { font-size: 1rem; min-height: 2.5rem; }
    :host([size='lg']) .item { font-size: 1rem; min-height: 3rem; }
    :host([selectable]) { cursor: pointer; }
    :host([selectable]:hover) { background: var(--token-surface-1, color-mix(in srgb, currentColor 6%, transparent)); }
    :host([selectable]:focus-visible) { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
    .details { align-items: center; display: flex; flex: 0 1 auto; gap: 0.5rem; max-width: 60%; min-width: 0; }
    ::slotted([slot='icon']) { flex: none; height: 1rem; width: 1rem; }
    .prefix { color: var(--token-text-muted, var(--subtext-color, inherit)); flex: none; }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .row { align-items: center; display: flex; gap: 0.25rem; min-width: 0; }
    .title, .subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .subtitle { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.8125rem; }
    .content { align-items: center; display: flex; flex: 1 1 0; flex-wrap: wrap; gap: 0.5rem; justify-content: flex-end; min-width: 0; text-align: right; }
  `;

  constructor() {
    super();
    this.size = 'sm';
    this.selectable = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKey);
    this.#syncRole();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKey);
  }

  get #inList(): boolean {
    const parent = this.parentElement;
    return !!parent && (parent.getAttribute('role') === 'list' || parent.localName === 'ul' || parent.localName === 'ol');
  }

  #syncRole(): void {
    const role = this.#inList ? 'listitem' : this.selectable ? 'button' : null;
    if (role) this.setAttribute('role', role);
    else if (['listitem', 'button'].includes(this.getAttribute('role') ?? '')) this.removeAttribute('role');
    if (this.selectable) {
      if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    } else if (this.getAttribute('tabindex') === '0') this.removeAttribute('tabindex');
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has('selectable')) this.#syncRole();
  }

  #onKey = (event: KeyboardEvent): void => {
    if (!this.selectable || event.target !== this) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.click();
    }
  };

  /** A cut title shows whole on hover. */
  #fullTitle = (event: MouseEvent): void => {
    const span = event.currentTarget as HTMLElement;
    span.title = span.scrollWidth > span.clientWidth ? (this.itemTitle ?? '') : '';
  };

  protected override render() {
    return html`<div class="item" part="item" data-name="list-item">
      <span class="details" part="details" data-name="list-item-details">
        <slot name="icon"></slot>
        ${this.itemPrefix ? html`<span class="prefix" part="prefix" data-name="prefix">${this.itemPrefix}</span>` : nothing}
        <span class="text">
          <span class="row"><span class="title" part="title" data-name="title" @mouseenter=${this.#fullTitle}>${this.itemTitle ?? nothing}</span><slot name="title"></slot></span>
          ${this.subtitle ? html`<span class="subtitle" part="subtitle" data-name="subtitle">${this.subtitle}</span>` : nothing}
        </span>
      </span>
      <span class="content" part="content" data-name="list-item-content"><slot></slot>${this.content ? html`<span data-name="content">${this.content}</span>` : nothing}</span>
    </div>`;
  }
}

if (!customElements.get('pf-list-item')) customElements.define('pf-list-item', PfListItem);

declare global {
  interface HTMLElementTagNameMap {
    'pf-list-item': PfListItem;
  }
}
