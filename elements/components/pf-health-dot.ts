import { css, html, svg } from 'lit';
import { PfComponent } from './component';

export type HealthStatus = 'good' | 'warning' | 'bad';

const NAMES: Record<HealthStatus, string> = { good: 'Healthy', warning: 'Warning', bad: 'Critical' };

/**
 * @category Feedback
 * @description A health status as a small glyph, self-contained: a circle for good, a triangle for a
 * warning and a diamond for bad, so the state reads from the shape as well as the colour. It's an
 * image named by the state ("Healthy", "Warning", "Critical", or `label`).
 * @prop status - `good` (default), `warning` (`warn` also works) or `bad`.
 * @prop size - `sm` (10px), `md` (16px, default) or `lg` (24px).
 * @prop label - Its name, instead of the state's.
 * @csspart glyph
 * @cssprop --pf-health-good - … `--pf-health-warning`, `--pf-health-bad`: the colours (green, amber, red).
 */
export class PfHealthDot extends PfComponent {
  static override properties = {
    status: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
  };
  declare status: HealthStatus | 'warn';
  declare size: 'sm' | 'md' | 'lg';
  declare label: string | undefined;

  static override styles = css`
    :host { align-items: center; display: inline-flex; vertical-align: middle; }
    svg { display: block; height: 16px; width: 16px; }
    :host([size='sm']) svg { height: 10px; width: 10px; }
    :host([size='lg']) svg { height: 24px; width: 24px; }
    .good { fill: var(--pf-health-good, #16a34a); }
    .warning { fill: var(--pf-health-warning, #f59e0b); }
    .bad { fill: var(--pf-health-bad, #dc2626); }
  `;

  constructor() {
    super();
    this.status = 'good';
    this.size = 'md';
  }

  /** The state, with `warn` read as `warning` and anything else as `good`. */
  get state(): HealthStatus {
    if (this.status === 'warn') return 'warning';
    return this.status === 'warning' || this.status === 'bad' ? this.status : 'good';
  }

  protected override render() {
    const state = this.state;
    const shape = state === 'warning'
      ? svg`<path class="warning" d="M8 1.5 15 14H1Z" stroke-linejoin="round"></path>`
      : state === 'bad'
        ? svg`<path class="bad" d="M8 1 15 8 8 15 1 8Z"></path>`
        : svg`<circle class="good" cx="8" cy="8" r="7"></circle>`;
    return html`<svg part="glyph" viewBox="0 0 16 16" role="img" aria-label=${this.label || NAMES[state]}>${shape}</svg>`;
  }
}

if (!customElements.get('pf-health-dot')) customElements.define('pf-health-dot', PfHealthDot);

declare global {
  interface HTMLElementTagNameMap {
    'pf-health-dot': PfHealthDot;
  }
}
