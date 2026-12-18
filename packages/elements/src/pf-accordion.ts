import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';

/** An item given as data to `pf-accordion`. */
export interface PfAccordionItemData {
  itemId: string;
  label?: string;
  content?: string;
  open?: boolean;
  disabled?: boolean;
}

/**
 * @category Layout
 * @description One collapsible section, self-contained around a native `<details>`: the browser opens
 * it with a click, Enter or Space, and opens it by itself when find-in-page lands inside. The height
 * animates where the browser can (`::details-content`). `pf-toggle` fires on every change, from the
 * user or a method; setting `open` doesn't fire it.
 * @prop itemId - Names the item for `pf-accordion`'s `toggleById` (`item-id`; also its `data-name`).
 * @prop label - The trigger's text, when the `accordion-trigger` slot is empty.
 * @prop content - Text content, when the default slot is empty.
 * @prop open - Open.
 * @prop disabled - Can't be opened or closed by the user.
 * @slot accordion-trigger - The trigger's content, instead of `label`.
 * @slot - The content.
 * @event pf-toggle - Opened or closed: `{ open }`. Bubbles, composed.
 * @csspart item, trigger, chevron, content
 */
export class PfAccordionItem extends PfComponent {
  static override properties = {
    itemId: { type: String, attribute: 'item-id', reflect: true },
    label: { type: String },
    content: { type: String },
    open: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare itemId: string;
  declare label: string;
  declare content: string;
  declare open: boolean;
  declare disabled: boolean;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; }
    :host([hidden]) { display: none; }
    details {
      border: 1px solid var(--token-border-muted, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 15%, transparent));
      border-radius: var(--pf-accordion-radius, 0.5rem);
      interpolate-size: allow-keywords;
    }
    summary {
      align-items: center;
      border-radius: inherit;
      cursor: pointer;
      display: flex;
      font-weight: 500;
      gap: 0.75rem;
      justify-content: space-between;
      list-style: none;
      padding: 0.75rem 1rem;
    }
    summary::-webkit-details-marker { display: none; }
    summary:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 5%, transparent); }
    summary:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    :host([disabled]) summary { color: var(--token-state-disabled-foreground, inherit); cursor: not-allowed; opacity: 0.55; }
    :host([disabled]) summary:hover { background: none; }
    .chevron {
      flex: none;
      height: 1rem;
      transition: rotate var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out);
      width: 1rem;
    }
    details[open] .chevron { rotate: 180deg; }
    .content { line-height: 1.5; padding: 0 1rem 1rem; }
    details::details-content {
      block-size: 0;
      overflow: clip;
      transition:
        block-size var(--duration-base, 0.3s) var(--ease-out-cubic, ease-out),
        content-visibility var(--duration-base, 0.3s) allow-discrete;
    }
    details[open]::details-content { block-size: auto; }
    @media (prefers-reduced-motion: reduce) {
      details::details-content { transition: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .chevron { transition: none; }
    }
  `;

  constructor() {
    super();
    this.itemId = '';
    this.label = '';
    this.content = '';
    this.open = false;
    this.disabled = false;
  }

  /** Opens it (fires `pf-toggle`). */
  show(): void {
    this.#set(true);
  }

  /** Closes it (fires `pf-toggle`). */
  hide(): void {
    this.#set(false);
  }

  /** Opens or closes it (fires `pf-toggle`). */
  toggle(force?: boolean): void {
    this.#set(force ?? !this.open);
  }

  #set(open: boolean): void {
    if (open === this.open) return;
    this.open = open;
    this.#emit();
  }

  #emit(): void {
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open: this.open }, bubbles: true, composed: true }));
  }

  #onClick = (event: Event): void => {
    if (this.disabled) event.preventDefault();
  };

  /** The browser opened or closed it (the user, or find-in-page). */
  #onToggle = (event: Event): void => {
    const open = (event.target as HTMLDetailsElement).open;
    if (open === this.open) return;
    this.open = open;
    this.#emit();
  };

  protected override render() {
    return html`<details part="item" data-name=${this.itemId || nothing} data-state=${this.open ? 'expanded' : 'collapsed'}
      .open=${live(this.open)} @toggle=${this.#onToggle}
      ><summary part="trigger" data-name="accordion-trigger" aria-disabled=${this.disabled ? 'true' : nothing} @click=${this.#onClick}
        ><span><slot name="accordion-trigger">${this.label}</slot></span
        ><svg class="chevron" part="chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg></summary
      ><div class="content" part="content" data-name="accordion-content"><slot>${this.content}</slot></div></details>`;
  }
}

/**
 * @category Layout
 * @description A stack of `pf-accordion-item`s, the page's own or from `items`, with methods to open,
 * close and toggle them together or by id. `exclusive` keeps one open at a time (the native
 * `<details name>` behaviour, which can't cross shadow roots, so the accordion does it).
 * @prop items - `{ itemId, label?, content?, open?, disabled? }[]`, rendered as items.
 * @prop defaultOpen - Opens every item when it first connects (`default-open`).
 * @prop exclusive - Opening one closes the others.
 * @slot - `pf-accordion-item` tags, when `items` isn't set.
 * @csspart list
 */
export class PfAccordion extends PfComponent {
  static override properties = {
    items: { attribute: false },
    defaultOpen: { type: Boolean, attribute: 'default-open' },
    exclusive: { type: Boolean, reflect: true },
  };
  declare items: PfAccordionItemData[] | undefined;
  declare defaultOpen: boolean;
  declare exclusive: boolean;

  static override styles = css`
    :host { display: block; }
    :host([hidden]) { display: none; }
    .list { display: flex; flex-direction: column; gap: var(--pf-accordion-gap, 0.5rem); }
  `;

  #openedByDefault = false;

  constructor() {
    super();
    this.defaultOpen = false;
    this.exclusive = false;
    this.addEventListener('pf-toggle', this.#onItemToggle);
  }

  /** Every item: the page's own, then those from `items`. */
  get accordionItems(): PfAccordionItem[] {
    return [...this.querySelectorAll<PfAccordionItem>('pf-accordion-item'), ...(this.renderRoot?.querySelectorAll<PfAccordionItem>('pf-accordion-item') ?? [])];
  }

  protected override async firstUpdated(): Promise<void> {
    if (this.defaultOpen && !this.#openedByDefault) {
      this.#openedByDefault = true;
      await Promise.resolve();
      this.openAll();
    }
  }

  /** Opens or closes the item with this `item-id`. */
  toggleById(itemId: string): void {
    this.accordionItems.find((item) => item.itemId === itemId)?.toggle();
  }

  openAll(): void {
    for (const item of this.accordionItems) if (!item.disabled) item.show();
  }

  closeAll(): void {
    for (const item of this.accordionItems) if (!item.disabled) item.hide();
  }

  toggleAll(): void {
    for (const item of this.accordionItems) if (!item.disabled) item.toggle();
  }

  #onItemToggle = (event: Event): void => {
    if (!this.exclusive || !(event as CustomEvent<{ open: boolean }>).detail.open) return;
    const opened = event.composedPath().find((n): n is PfAccordionItem => n instanceof PfAccordionItem);
    for (const item of this.accordionItems) if (item !== opened && item.open) item.hide();
  };

  protected override render() {
    return html`<div class="list" part="list"><slot></slot>${this.items?.map(
      (item) => html`<pf-accordion-item item-id=${item.itemId} label=${item.label ?? ''} content=${item.content ?? ''}
        ?open=${!!item.open} ?disabled=${!!item.disabled}></pf-accordion-item>`,
    ) ?? nothing}</div>`;
  }
}

if (!customElements.get('pf-accordion-item')) customElements.define('pf-accordion-item', PfAccordionItem);
if (!customElements.get('pf-accordion')) customElements.define('pf-accordion', PfAccordion);

declare global {
  interface HTMLElementTagNameMap {
    'pf-accordion': PfAccordion;
    'pf-accordion-item': PfAccordionItem;
  }
}
