import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

/**
 * @category Feedback
 * @description A short label or status: a type for its colour, low impact (a tint and a border,
 * the default) or high (a solid fill), two sizes, rounded ends, and an icon before the label. For
 * markup only (server HTML, table cells), the `pf-badge` CSS classes give the same look.
 * @prop label - The text; the default slot adds content after it.
 * @prop type - `default`, `info`, `success`, `warning`, `error` or `disabled`.
 * @prop impact - `low` (default) or `high`.
 * @prop size - `sm` (default) or `lg`.
 * @prop rounded - Fully rounded ends.
 * @prop plain - Just the text, no badge: for values a status column shows as words ("Not applicable").
 * @slot icon - An icon before the label.
 * @slot - Content after the label.
 * @csspart badge, label
 * @cssprop --pf-badge-bg, --pf-badge-fg - Override the type's colours.
 */
export class PfBadge extends PfComponent {
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'label';
  static override properties = {
    label: { type: String },
    type: { type: String, reflect: true },
    impact: { type: String, reflect: true },
    size: { type: String, reflect: true },
    rounded: { type: Boolean, reflect: true },
    plain: { type: Boolean, reflect: true },
  };
  declare label: string | undefined;
  declare type: 'default' | 'info' | 'success' | 'warning' | 'error' | 'disabled';
  declare impact: 'low' | 'high';
  declare size: 'sm' | 'lg';
  declare rounded: boolean;
  declare plain: boolean;

  static override styles = css`
    :host {
      --_bg: var(--token-surface-0, var(--surface2, #f4f4f5));
      --_fg: var(--token-text-foreground, var(--text-color, #111));
      --_border: color-mix(in srgb, var(--pf-badge-fg, var(--_fg)) 30%, transparent);
      display: inline-flex;
      vertical-align: middle;
    }
    :host([hidden]) { display: none; }
    .badge {
      align-items: center;
      background: var(--pf-badge-bg, var(--_bg));
      border: 1px solid var(--_border);
      border-radius: var(--token-badge-radius, 0.25rem);
      color: var(--pf-badge-fg, var(--_fg));
      cursor: default;
      display: inline-flex;
      font-size: 0.75rem;
      gap: 0.25rem;
      line-height: 1rem;
      padding: 0.125rem 0.375rem;
      white-space: nowrap;
    }
    :host([size='lg']) .badge { font-size: 0.875rem; line-height: 1.25rem; padding: 0.25rem 0.5rem; }
    :host([rounded]) .badge { border-radius: 9999px; }
    ::slotted([slot='icon']) { flex: none; height: 1em; width: 1em; }
    .label:empty { display: none; }

    :host([type='info']) { --_bg: var(--token-state-info-background, #eff6ff); --_fg: var(--token-state-info-foreground, #1e40af); }
    :host([type='success']) { --_bg: var(--token-state-success-background, #f0fdf4); --_fg: var(--token-state-success-foreground, #166534); }
    :host([type='warning']) { --_bg: var(--token-state-warning-background, #fefce8); --_fg: var(--token-state-warning-foreground, #854d0e); }
    :host([type='error']) { --_bg: var(--token-state-error-background, #fef2f2); --_fg: var(--token-state-error-foreground, #991b1b); }
    :host([type='disabled']) { --_bg: transparent; --_fg: color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 50%, transparent); }

    :host([impact='high']) { --_border: transparent; --_bg: var(--token-surface-inv, var(--token-text-foreground, var(--text-color, #111))); --_fg: var(--token-text-inv, var(--text-color-inv, #fff)); }
    :host([impact='high'][type='info']) { --_bg: var(--token-state-info-accent, #1d4ed8); --_fg: var(--token-button-foreground-inv, #fff); }
    :host([impact='high'][type='success']) { --_bg: var(--token-state-success-accent, #15803d); --_fg: var(--token-button-foreground-inv, #fff); }
    :host([impact='high'][type='warning']) { --_bg: var(--token-state-warning-accent, #a16207); --_fg: var(--token-button-foreground-inv, #fff); }
    :host([impact='high'][type='error']) { --_bg: var(--token-state-error-accent, #b91c1c); --_fg: var(--token-button-foreground-inv, #fff); }
    :host([impact='high'][type='disabled']) { --_bg: var(--token-state-disabled-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 40%, transparent)); --_fg: var(--token-state-disabled-foreground, var(--token-text-inv, var(--text-color-inv, #fff))); }
    :host([plain]) .badge { background: none; border-color: transparent; color: inherit; font-weight: inherit; padding-inline: 0; }
  `;

  constructor() {
    super();
    this.type = 'default';
    this.impact = 'low';
    this.size = 'sm';
    this.rounded = false;
    this.plain = false;
  }

  protected override render() {
    return html`<span class="badge" part="badge"><slot name="icon"></slot><span class="label" part="label" data-name="badge-label">${this.label ?? nothing}</span><slot></slot></span>`;
  }
}

if (!customElements.get('pf-badge')) customElements.define('pf-badge', PfBadge);

declare global {
  interface HTMLElementTagNameMap {
    'pf-badge': PfBadge;
  }
}
