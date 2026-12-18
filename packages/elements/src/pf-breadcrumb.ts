import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { breadcrumb } from './messages/breadcrumb';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...breadcrumb };

const CHEVRON = html`<svg class="sep" part="separator" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>`;

/** What `pf-select` carries when a crumb is followed. */
export interface PfBreadcrumbSelectDetail {
  index: number;
  label: string;
  href: string | null;
}

/**
 * @category Navigation
 * @description One step of a `pf-breadcrumb`: a link (`href`), a link-like control the page answers
 * through the breadcrumb's `pf-select` (no `href`), or the current page (`current`, not a link,
 * `aria-current="page"`). The label is the tag's content, or `label`; its casing is kept as written.
 * @prop label - The text, when the tag has no content.
 * @prop href - Where it goes; without it, Enter and clicks fire the breadcrumb's `pf-select`.
 * @prop current - The page the user is on (`is_active`): plain text, marked for screen readers.
 * @slot - The label.
 * @csspart link, current, separator
 */
export class PfBreadcrumbItem extends PfComponent {
  static override properties = {
    label: { type: String },
    href: { type: String, reflect: true },
    current: { type: Boolean, reflect: true },
  };
  declare label: string;
  declare href: string | undefined;
  declare current: boolean;

  static override styles = css`
    :host { align-items: center; display: inline-flex; gap: 0.5rem; min-width: 0; }
    :host([hidden]) { display: none; }
    .sep { color: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 45%, transparent); flex: none; height: 0.875rem; width: 0.875rem; }
    :host([data-first]) .sep { display: none; }
    .link {
      border-radius: 0.125rem;
      color: inherit;
      cursor: pointer;
      text-decoration: none;
      text-underline-offset: 0.2em;
    }
    .link:hover { color: var(--token-text-foreground, var(--text-color, inherit)); text-decoration: underline; }
    .link:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    .current { color: var(--token-text-foreground, var(--text-color, inherit)); font-weight: 500; }
  `;

  constructor() {
    super();
    this.label = '';
    this.current = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
  }

  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && !this.href) {
      event.preventDefault();
      (event.currentTarget as HTMLElement).click();
    }
  };

  protected override render() {
    const label = html`<slot></slot>${this.label}`;
    return html`${CHEVRON}${this.current
      ? html`<span class="current" part="current" aria-current="page" data-name="breadcrumb-current">${label}</span>`
      : html`<a class="link" part="link" data-name="breadcrumb-link" href=${this.href ?? nothing}
          role=${this.href ? nothing : 'link'} tabindex=${this.href ? nothing : '0'} @keydown=${this.#onKeyDown}>${label}</a>`}`;
  }
}

/**
 * @category Navigation
 * @description Where the page sits: a labelled `<nav>` holding a list of `pf-breadcrumb-item`s, the
 * current page last, with chevrons between them hidden from screen readers. The items are the
 * page's own tags, or `values` (the last one current). A long trail wraps. Following a crumb fires
 * `pf-select` with its index; it's cancelable, so a page with its own router can take over a link.
 * @prop values - Labels to render as items, the last current.
 * @prop getPrefix - A function from an item's index to a prefix (`(i) => 'Level ' + (i + 1)`), with `prefix-delimiter` between it and the label.
 * @prop label - The navigation landmark's name ("Breadcrumb").
 * @slot - `pf-breadcrumb-item` tags, when `values` isn't set.
 * @event pf-select - A crumb was followed: `{ index, label, href }`. Cancelable (a link then isn't followed). Bubbles, composed.
 * @csspart nav, list
 */
export class PfBreadcrumb extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    values: { attribute: false },
    getPrefix: { attribute: false },
    prefixDelimiter: { type: String, attribute: 'prefix-delimiter' },
    label: { type: String },
  };
  declare values: string[] | undefined;
  declare getPrefix: ((index: number) => string) | undefined;
  declare prefixDelimiter: string;
  declare label: string | undefined;

  static override styles = css`
    :host { color: var(--token-text-muted, var(--subtext-color, inherit)); display: block; font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    .list { align-items: center; display: flex; flex-wrap: wrap; gap: 0.25rem 0.5rem; list-style: none; margin: 0; padding: 0; }
  `;

  constructor() {
    super();
    this.prefixDelimiter = '';
  }

  get #items(): PfBreadcrumbItem[] {
    const root = this.values ? this.renderRoot : this;
    return [...(root?.querySelectorAll<PfBreadcrumbItem>('pf-breadcrumb-item') ?? [])];
  }

  /** Only the breadcrumb knows which item comes first (its own, or one rendered from `values`). */
  #markFirst = (): void => {
    this.#items.forEach((item, i) => item.toggleAttribute('data-first', i === 0));
  };

  protected override updated(): void {
    this.#markFirst();
  }

  #onClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const link = path.find((n) => n instanceof HTMLElement && n.classList.contains('link'));
    const item = path.find((n): n is PfBreadcrumbItem => n instanceof PfBreadcrumbItem);
    if (!link || !item) return;
    const index = this.#items.indexOf(item);
    const detail: PfBreadcrumbSelectDetail = { index, label: (item.textContent?.trim() || item.label).trim(), href: item.href ?? null };
    const go = this.dispatchEvent(new CustomEvent('pf-select', { detail, bubbles: true, composed: true, cancelable: true }));
    if (!go) event.preventDefault();
  };

  protected override render() {
    const values = this.values;
    return html`<nav part="nav" aria-label=${(this.label ?? this.#i18n.t.breadcrumb)} data-name="breadcrumb" @click=${this.#onClick}
      ><div class="list" part="list" role="list"><slot @slotchange=${this.#markFirst}></slot>${values?.map(
        (value, i) => html`<pf-breadcrumb-item ?current=${i === values.length - 1}
          label=${`${this.getPrefix?.(i) ?? ''}${this.getPrefix ? this.prefixDelimiter : ''}${value}`}></pf-breadcrumb-item>`,
      ) ?? nothing}</div></nav>`;
  }
}

if (!customElements.get('pf-breadcrumb-item')) customElements.define('pf-breadcrumb-item', PfBreadcrumbItem);
if (!customElements.get('pf-breadcrumb')) customElements.define('pf-breadcrumb', PfBreadcrumb);

declare global {
  interface HTMLElementTagNameMap {
    'pf-breadcrumb': PfBreadcrumb;
    'pf-breadcrumb-item': PfBreadcrumbItem;
  }
}
