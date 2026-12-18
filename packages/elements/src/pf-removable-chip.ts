import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common };

/**
 * @category Utilities
 * @description A chip with a remove button (an applied filter, a picked tag), self-contained:
 * the chip and its button are in shadow DOM, the text is the tag's content (in the server HTML). It
 * looks like `pf-chip`, so the two sit together in a `pf-chip-group`.
 *
 * The button is named "Remove" and the chip's text ("Remove TypeScript"). Enter, Space, Delete or
 * Backspace on it remove the chip. Removing fires `pf-remove`; unless the page cancels it the chip
 * hides itself (and its list item). A page that keeps the list (React) cancels it and drops the
 * chip from its state. Either way, focus moves to the next chip's button, or the previous one's.
 * @slot - The chip's text.
 * @prop value - What `pf-remove` reports (defaults to the text).
 * @prop removeLabel - The button's verb (`remove-label`, default "Remove"); the chip's text follows.
 * @prop disabled - No remove button.
 * @event pf-remove - The remove button was used; `detail.value`. Bubbles and is cancelable.
 * @csspart chip, remove
 */
export class PfRemovableChip extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    value: { type: String },
    removeLabel: { type: String, attribute: 'remove-label' },
    disabled: { type: Boolean, reflect: true },
  };
  declare value: string | undefined;
  declare removeLabel: string | undefined;
  declare disabled: boolean;

  static override styles = css`
    :host { display: inline-flex; }
    :host([hidden]) { display: none; }
    .chip {
      align-items: center;
      background: var(--pf-chip-bg, var(--token-surface-0, var(--surface2, color-mix(in srgb, currentColor 8%, transparent))));
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 15%, transparent);
      border-radius: 9999px;
      color: var(--pf-chip-fg, var(--token-text-foreground, var(--text-color, inherit)));
      display: inline-flex;
      font-size: 0.8125rem;
      gap: 0.25rem;
      line-height: 1.25rem;
      padding: 0.125rem 0.25rem 0.125rem 0.625rem;
      white-space: nowrap;
    }
    :host([disabled]) .chip { padding-right: 0.625rem; }
    .remove {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      height: 1.25rem;
      justify-content: center;
      opacity: 0.7;
      padding: 0;
      width: 1.25rem;
    }
    .remove:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); opacity: 1; }
    .remove:focus-visible { opacity: 1; outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
    svg { height: 0.75rem; width: 0.75rem; }
  `;

  constructor() {
    super();
    this.disabled = false;
  }

  get #text(): string {
    return (this.textContent ?? '').trim();
  }

  get #button(): HTMLButtonElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.remove');
  }

  /** Focus the remove button (used to move focus between chips). */
  override focus(options?: FocusOptions): void {
    const button = this.#button;
    if (button) button.focus(options);
    else super.focus(options);
  }

  /** The removable chips beside this one: in the same list, or the same parent. */
  #siblings(): PfRemovableChip[] {
    const scope = this.closest('ul, ol, [role="list"]') ?? this.parentElement;
    if (!scope) return [this];
    return [...scope.querySelectorAll<PfRemovableChip>('pf-removable-chip')].filter((chip) => !chip.hidden && !chip.disabled);
  }

  /** Remove this chip as its button does: fires `pf-remove`. Returns false when the page cancelled it. */
  dismiss(): boolean {
    const siblings = this.#siblings();
    const at = siblings.indexOf(this);
    const next = siblings[at + 1] ?? siblings[at - 1];
    const event = new CustomEvent('pf-remove', { detail: { value: this.value ?? this.#text }, bubbles: true, cancelable: true });
    if (!this.dispatchEvent(event)) {
      next?.focus();
      return false;
    }
    this.hidden = true;
    // Its list item only holds the chip: hide that too, so screen readers don't count an empty item.
    const item = this.parentElement;
    if (item?.tagName === 'LI' && item.children.length === 1) item.hidden = true;
    next?.focus();
    return true;
  }

  #onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.dismiss();
    }
  };

  protected override render() {
    return html`
      <span class="chip" part="chip"><slot @slotchange=${() => this.requestUpdate()}></slot>${this.disabled
        ? nothing
        : html`<button class="remove" part="remove" type="button" aria-label=${(this.#text ? format(this.#i18n.t.removeItem, { label: this.removeLabel ?? this.#i18n.t.remove, item: this.#text }) : this.removeLabel ?? this.#i18n.t.remove)}
            @click=${() => this.dismiss()} @keydown=${this.#onKeydown}>
            <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>
          </button>`}</span>
    `;
  }
}

if (!customElements.get('pf-removable-chip')) customElements.define('pf-removable-chip', PfRemovableChip);

declare global {
  interface HTMLElementTagNameMap {
    'pf-removable-chip': PfRemovableChip;
  }
}
