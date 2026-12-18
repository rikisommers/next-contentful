import { css, html, type PropertyValues } from 'lit';
import { PfComponent } from './component';

export type DescriptionLayout = 'rows' | 'stacked' | 'grid';

/**
 * @category Layout
 * @description Terms and their details (project facts, settings, metadata), as
 * `pf-description-item`s. Layouts: `rows` (the term beside its details, stacking on narrow
 * screens), `stacked` (the term above) or `grid` (pairs in columns).
 * @slot - `pf-description-item`s.
 * @prop layout - `rows` (default), `stacked` or `grid`. Reflected.
 * @prop label - Names the list.
 * @cssprop --pf-description-term-width - The term column in `rows` (default `minmax(8rem, 1fr)`).
 * @cssprop --pf-description-min - The narrowest column in `grid` (default 10rem).
 */
export class PfDescriptionList extends PfComponent {
  static override properties = {
    layout: { reflect: true },
    label: {},
  };
  declare layout: DescriptionLayout;
  declare label: string | undefined;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: flex; flex-direction: column; font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    :host([layout='stacked']) ::slotted(*) { --_pf-dl-columns: 1fr; }
    :host([layout='grid']) { display: grid; gap: 1rem 2rem; grid-template-columns: repeat(auto-fill, minmax(var(--pf-description-min, 10rem), 1fr)); }
    :host([layout='grid']) ::slotted(*) { --_pf-dl-columns: 1fr; --_pf-dl-border: 0; --_pf-dl-padding: 0; }
    ::slotted(:last-child) { --_pf-dl-border: 0; }
  `;

  constructor() {
    super();
    this.layout = 'rows';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A list of term and details groups: screen readers count the pairs.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'list');
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label);
      else if (changed.get('label')) this.removeAttribute('aria-label');
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

/**
 * @category Layout
 * @description One term and its details in a `pf-description-list`.
 * @slot - The details.
 * @slot term - The term, instead of the `term` attribute (for a link or an icon).
 * @prop term - The term.
 * @csspart term, details
 */
export class PfDescriptionItem extends PfComponent {
  static override properties = { term: {} };
  declare term: string;

  static override styles = css`
    :host {
      border-bottom: var(--_pf-dl-border, 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 10%, transparent));
      display: grid;
      gap: 0.25rem 1rem;
      grid-template-columns: var(--_pf-dl-columns, var(--pf-description-term-width, minmax(8rem, 1fr)) 2fr);
      padding: var(--_pf-dl-padding, 0.625rem 0);
    }
    :host([hidden]) { display: none; }
    .term { color: var(--token-text-muted, var(--subtext-color, inherit)); font-weight: 500; }
    .details { min-width: 0; overflow-wrap: anywhere; }
    @media (max-width: 30rem) { :host { grid-template-columns: 1fr; } }
  `;

  constructor() {
    super();
    this.term = '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
  }

  protected override render() {
    return html`<div class="term" part="term" role="term"><slot name="term">${this.term}</slot></div><div class="details" part="details" role="definition"><slot></slot></div>`;
  }
}

if (!customElements.get('pf-description-list')) customElements.define('pf-description-list', PfDescriptionList);
if (!customElements.get('pf-description-item')) customElements.define('pf-description-item', PfDescriptionItem);

declare global {
  interface HTMLElementTagNameMap {
    'pf-description-list': PfDescriptionList;
    'pf-description-item': PfDescriptionItem;
  }
}
