import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

const chipLook = css`
  .chip {
    align-items: center;
    background: var(--pf-chip-bg, var(--token-surface-0, var(--surface2, color-mix(in srgb, currentColor 8%, transparent))));
    border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 15%, transparent);
    border-radius: 9999px;
    box-sizing: border-box;
    color: var(--pf-chip-fg, var(--token-text-foreground, var(--text-color, inherit)));
    display: inline-flex;
    font: inherit;
    font-size: 0.8125rem;
    gap: 0.375rem;
    line-height: 1.25rem;
    padding: 0.125rem 0.625rem;
    text-decoration: none;
    white-space: nowrap;
  }
  :host([size='sm']) .chip { font-size: 0.75rem; line-height: 1rem; padding: 0.0625rem 0.5rem; }
  :host([selected]) .chip { background: var(--token-state-active-accent, var(--accent-pri, #111)); border-color: transparent; color: var(--token-color-brand-primary-foreground, var(--text-on-accent, var(--token-text-inv, #fff))); }
  :host([disabled]) .chip { opacity: 0.5; pointer-events: none; }
  a.chip, button.chip { cursor: pointer; }
  a.chip:hover, button.chip:hover { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
  .chip:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
  ::slotted([slot='icon']) { flex: none; height: 1em; width: 1em; }
`;

/**
 * @category Utilities
 * @description A chip: a short label for a tag, a skill, a filter. Plain by default; with
 * `href` it is a link, with `toggle` a button that turns `selected` on and off (a filter chip).
 * The text is the tag's content, in the server HTML. Put chips in a `pf-chip-group` to name the
 * set and have screen readers count them. A chip with a remove button is `pf-removable-chip`.
 * @slot - The text.
 * @slot icon - Before the text.
 * @prop href - Makes the chip a link; `target` and `rel` pass to it.
 * @prop toggle - Makes the chip a button that switches `selected` (`aria-pressed`).
 * @prop selected - Chosen: filled with the accent. Reflected. On a link it marks the current page.
 * @prop size - `md` (default) or `sm`. Reflected.
 * @prop disabled - Dimmed, and a link or button can't be used.
 * @event pf-change - A toggle chip was pressed: `{ selected }`, the new state.
 * @cssprop --pf-chip-bg, --pf-chip-fg - The chip's colours.
 * @csspart chip
 */
export class PfChip extends PfComponent {
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };
  static override properties = {
    href: {},
    target: {},
    rel: {},
    toggle: { type: Boolean },
    selected: { type: Boolean, reflect: true },
    size: { reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare href: string | undefined;
  declare target: string | undefined;
  declare rel: string | undefined;
  declare toggle: boolean;
  declare selected: boolean;
  declare size: 'md' | 'sm';
  declare disabled: boolean;

  static override styles = [css`:host { display: inline-flex; } :host([hidden]) { display: none; }`, chipLook];

  constructor() {
    super();
    this.toggle = false;
    this.selected = false;
    this.size = 'md';
    this.disabled = false;
  }

  #press = (): void => {
    this.selected = !this.selected;
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { selected: this.selected }, bubbles: true, composed: true }));
  };

  protected override render() {
    const content = html`<slot name="icon"></slot><slot></slot>`;
    if (this.href && !this.toggle) {
      return html`<a class="chip" part="chip" href=${this.disabled ? nothing : this.href} target=${this.target ?? nothing} rel=${this.rel ?? nothing}
        aria-current=${this.selected ? 'page' : nothing} aria-disabled=${this.disabled ? 'true' : nothing}>${content}</a>`;
    }
    if (this.toggle) {
      return html`<button class="chip" part="chip" type="button" aria-pressed=${String(this.selected)} ?disabled=${this.disabled} @click=${this.#press}>${content}</button>`;
    }
    return html`<span class="chip" part="chip">${content}</span>`;
  }
}

/**
 * @category Utilities
 * @description A set of chips (`pf-chip`, `pf-removable-chip`) in a wrapping row. It is a list,
 * named by `label`, so screen readers say how many chips there are.
 * @slot - The chips.
 * @prop label - Names the list.
 * @cssprop --pf-chip-gap - Space between chips (default 0.5rem).
 */
export class PfChipGroup extends PfComponent {
  static override properties = { label: {} };
  declare label: string | undefined;

  static override styles = css`
    :host { display: flex; flex-wrap: wrap; gap: var(--pf-chip-gap, 0.5rem); }
    :host([hidden]) { display: none; }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'list');
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label);
      else if (changed.get('label')) this.removeAttribute('aria-label');
    }
  }

  /** Each chip is a list item. */
  #markItems = (): void => {
    for (const el of this.children) if (!el.hasAttribute('role')) el.setAttribute('role', 'listitem');
  };

  protected override firstUpdated(): void {
    this.#markItems();
  }

  protected override render() {
    return html`<slot @slotchange=${this.#markItems}></slot>`;
  }
}

if (!customElements.get('pf-chip')) customElements.define('pf-chip', PfChip);
if (!customElements.get('pf-chip-group')) customElements.define('pf-chip-group', PfChipGroup);

declare global {
  interface HTMLElementTagNameMap {
    'pf-chip': PfChip;
    'pf-chip-group': PfChipGroup;
  }
}
