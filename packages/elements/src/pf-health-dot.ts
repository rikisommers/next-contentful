import { css, html, svg } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { healthDot } from './messages/health-dot';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...healthDot };

export type HealthStatus = 'good' | 'warning' | 'bad' | 'disabled';
export type HealthDisplay = 'dot' | 'bar';


/**
 * @category Feedback
 * @description A health status as a small glyph, self-contained: a circle for good, a triangle for a
 * warning, a diamond for bad and a ring for disabled, so the state reads from the shape as well as
 * the colour. It's an image named by the state ("Healthy", "Warning", "Critical", "Disabled", or
 * `label`). `display="bar"` draws a bar down the left edge of its positioned container instead (a
 * `pf-table` cell is one), for a row's status at a glance; it is still named.
 * @prop status - `good` (default), `warning` (`warn` also works), `bad` or `disabled`.
 * @prop display - `dot` (default) or `bar`.
 * @prop size - `sm` (10px), `md` (16px, default) or `lg` (24px).
 * @prop label - Its name, instead of the state's.
 * @csspart glyph
 * @cssprop --pf-health-good - … `--pf-health-warning`, `--pf-health-bad`, `--pf-health-disabled`: the colours (green, amber, red, grey).
 * @cssprop --pf-health-bar-width - The bar's width (8px).
 */
export class PfHealthDot extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'status';
  static override properties = {
    status: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
    display: { type: String, reflect: true },
  };
  declare status: HealthStatus | 'warn';
  declare size: 'sm' | 'md' | 'lg';
  declare label: string | undefined;
  declare display: HealthDisplay;

  static override styles = css`
    :host { align-items: center; display: inline-flex; vertical-align: middle; }
    svg { display: block; height: 16px; width: 16px; }
    :host([size='sm']) svg { height: 10px; width: 10px; }
    :host([size='lg']) svg { height: 24px; width: 24px; }
    .good { fill: var(--pf-health-good, #16a34a); }
    .warning { fill: var(--pf-health-warning, #f59e0b); }
    .bad { fill: var(--pf-health-bad, #dc2626); }
    .disabled { fill: none; stroke: var(--pf-health-disabled, #94a3b8); stroke-width: 3; }
    :host([display='bar']) { inset-block: 0; inset-inline-start: 0; position: absolute; width: var(--pf-health-bar-width, 8px); }
    .bar { display: block; height: 100%; width: 100%; }
    .bar.good { background: var(--pf-health-good, #16a34a); }
    .bar.warning { background: var(--pf-health-warning, #f59e0b); }
    .bar.bad { background: var(--pf-health-bad, #dc2626); }
    .bar.disabled { background: var(--pf-health-disabled, #94a3b8); }
  `;

  constructor() {
    super();
    this.status = 'good';
    this.size = 'md';
    this.display = 'dot';
  }

  /** The state, with `warn` read as `warning` and anything else as `good`. */
  get state(): HealthStatus {
    if (this.status === 'warn') return 'warning';
    return this.status === 'warning' || this.status === 'bad' || this.status === 'disabled' ? this.status : 'good';
  }

  protected override render() {
    const state = this.state;
    const t = this.#i18n.t;
    const name = this.label || { good: t.healthGood, warning: t.healthWarning, bad: t.healthBad, disabled: t.disabled }[state];
    if (this.display === 'bar') return html`<span class="bar ${state}" part="glyph" role="img" aria-label=${name}></span>`;
    const shape = state === 'warning'
      ? svg`<path class="warning" d="M8 1.5 15 14H1Z" stroke-linejoin="round"></path>`
      : state === 'bad'
        ? svg`<path class="bad" d="M8 1 15 8 8 15 1 8Z"></path>`
        : state === 'disabled'
          ? svg`<circle class="disabled" cx="8" cy="8" r="5.5"></circle>`
          : svg`<circle class="good" cx="8" cy="8" r="7"></circle>`;
    return html`<svg part="glyph" viewBox="0 0 16 16" role="img" aria-label=${name}>${shape}</svg>`;
  }
}

if (!customElements.get('pf-health-dot')) customElements.define('pf-health-dot', PfHealthDot);

declare global {
  interface HTMLElementTagNameMap {
    'pf-health-dot': PfHealthDot;
  }
}
