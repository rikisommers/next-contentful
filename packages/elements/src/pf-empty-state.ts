import { css, html, nothing, svg } from 'lit';
import { PfComponent } from './component';

export type PfEmptyStateSize = 'xs' | 'sm' | 'md' | 'lg';
export type PfEmptyStateType = 'none' | 'chart-no-data' | 'no-data' | 'no-results' | 'no-access';

/** The pictures, drawn in the text colour, faintly. */
const PICTURES: Record<Exclude<PfEmptyStateType, 'none' | 'chart-no-data'>, ReturnType<typeof svg>> = {
  'no-data': svg`<path d="M8 24 32 12l24 12v24L32 60 8 48Z"/><path d="m8 24 24 12 24-12M32 36v24"/>`,
  'no-results': svg`<circle cx="27" cy="27" r="17"/><path d="m40 40 16 16M21 27h12" stroke-linecap="round"/>`,
  'no-access': svg`<rect x="12" y="28" width="40" height="30" rx="4"/><path d="M20 28v-8a12 12 0 0 1 24 0v8M32 40v8" stroke-linecap="round"/>`,
};

/** Empty axes and a flat, faint line behind the text. */
const CHART = svg`<path d="M0 150h400M0 100h400M0 50h400" stroke-opacity="0.35" stroke-dasharray="4 6"/><path d="M0 120c40-6 70 10 110 4s60-34 100-30 70 30 110 22 60-20 80-18" stroke-opacity="0.6"/>`;

/**
 * @category Feedback
 * @description What shows where content would be: nothing yet, nothing matched, no access, or still
 * loading. A picture for the situation (`type`), a heading, a line of text and actions (the default
 * slot). Choose the type by cause: `no-data` for a collection that is empty (offer to create one),
 * `no-results` when a search or filter matched nothing, `no-access` when permissions hide it,
 * `chart-no-data` behind an empty chart. A failed load is not an empty state: use `pf-message` with
 * a retry.
 * @prop heading - The heading (`heading`).
 * @prop content - A line of text below it.
 * @prop type - The picture: `none` (default), `no-data`, `no-results`, `no-access`, `chart-no-data`.
 * @prop size - `xs` (a row: picture and text side by side), `sm`, `md` (default) or `lg` (room around it).
 * @prop loading - A spinner before the heading; the text is announced as a status.
 * @prop level - Renders the heading as `h2`…`h6` (default: a paragraph, so it doesn't join the page outline).
 * @slot icon - Your own icon, instead of the picture.
 * @slot - Actions and further content, below the text.
 * @csspart container, picture, heading, content, spinner
 * @cssprop --pf-empty-state-bg - The background (default a faint tint of the text colour).
 * @cssprop --pf-empty-state-radius - The corners (0.75rem).
 */
export class PfEmptyState extends PfComponent {
  static override properties = {
    heading: { type: String },
    content: { type: String },
    type: { type: String, reflect: true },
    size: { type: String, reflect: true },
    loading: { type: Boolean, reflect: true },
    level: { type: Number },
    _actions: { state: true },
  };
  declare heading: string | undefined;
  declare content: string | undefined;
  declare type: PfEmptyStateType;
  declare size: PfEmptyStateSize;
  declare loading: boolean;
  declare level: number | undefined;
  declare _actions: boolean;

  static override styles = css`
    :host { display: block; }
    :host([hidden]) { display: none; }
    .container {
      align-items: center;
      background: var(--pf-empty-state-bg, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 4%, transparent));
      border-radius: var(--pf-empty-state-radius, 0.75rem);
      box-sizing: border-box;
      color: var(--token-text-muted, var(--subtext-color, inherit));
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      justify-content: center;
      overflow: hidden;
      padding: 10vh 1.5rem;
      position: relative;
      text-align: center;
      width: 100%;
    }
    :host([size='xs']) .container { flex-direction: row; justify-content: flex-start; padding: 1rem; text-align: left; }
    :host([size='sm']) .container { padding: 5vh 1rem; }
    :host([size='lg']) .container { padding: 15vh 2rem; }
    .picture { color: color-mix(in srgb, currentColor 55%, transparent); display: flex; flex: none; position: relative; z-index: 1; }
    .picture svg { fill: none; height: 4rem; stroke: currentColor; stroke-linejoin: round; stroke-width: 2.5; width: 4rem; }
    :host([size='xs']) .picture svg { height: 2rem; width: 2rem; }
    :host([size='lg']) .picture svg { height: 5rem; width: 5rem; }
    .chart { inset: 0; position: absolute; }
    .chart svg { fill: none; height: 100%; stroke: color-mix(in srgb, currentColor 60%, transparent); stroke-width: 1; width: 100%; }
    .chart path { vector-effect: non-scaling-stroke; }
    ::slotted([slot='icon']) { height: 2rem; width: 2rem; }
    .text { align-items: center; display: flex; flex-direction: column; gap: 0.25rem; position: relative; z-index: 1; }
    :host([size='xs']) .text { align-items: flex-start; }
    .status { align-items: center; display: flex; gap: 0.5rem; }
    .heading { color: var(--token-text-foreground, var(--text-color, inherit)); font-size: 0.875rem; font-weight: 600; margin: 0; }
    .content { font-size: 0.875rem; margin: 0; max-width: 40ch; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; position: relative; z-index: 1; }
    :host([size='xs']) .actions { justify-content: flex-start; }
    .actions[hidden] { display: none; }
    .spinner {
      animation: spin 0.8s linear infinite;
      border: 2px solid color-mix(in srgb, currentColor 25%, transparent);
      border-radius: 50%;
      border-top-color: var(--token-state-active-accent, var(--accent-pri, currentColor));
      box-sizing: border-box;
      flex: none;
      height: 1rem;
      width: 1rem;
    }
    @keyframes spin { to { transform: rotate(1turn); } }
    @media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2.4s; } }
  `;

  constructor() {
    super();
    this.type = 'none';
    this.size = 'md';
    this.loading = false;
    this._actions = false;
  }

  #picture() {
    if (this.type === 'chart-no-data') {
      return html`<span class="chart" part="picture" aria-hidden="true"><svg viewBox="0 0 400 173" preserveAspectRatio="none">${CHART}</svg></span>`;
    }
    const picture = PICTURES[this.type as keyof typeof PICTURES];
    return picture ? html`<span class="picture" part="picture" aria-hidden="true"><svg viewBox="0 0 64 64">${picture}</svg></span>` : nothing;
  }

  #heading() {
    if (!this.heading) return nothing;
    const level = this.level && this.level >= 2 && this.level <= 6 ? this.level : 0;
    const text = this.heading;
    switch (level) {
      case 2: return html`<h2 class="heading" part="heading">${text}</h2>`;
      case 3: return html`<h3 class="heading" part="heading">${text}</h3>`;
      case 4: return html`<h4 class="heading" part="heading">${text}</h4>`;
      case 5: return html`<h5 class="heading" part="heading">${text}</h5>`;
      case 6: return html`<h6 class="heading" part="heading">${text}</h6>`;
      default: return html`<p class="heading" part="heading">${text}</p>`;
    }
  }

  protected override render() {
    return html`<div class="container" part="container" data-name="empty-state-container" aria-busy=${this.loading ? 'true' : nothing}>
      ${this.#picture()}
      <span class="picture" ?hidden=${this.type !== 'none'}><slot name="icon"></slot></span>
      <div class="text" role=${this.loading ? 'status' : nothing}>
        <div class="status">${this.loading ? html`<span class="spinner" part="spinner" aria-hidden="true"></span>` : nothing}${this.#heading()}</div>
        ${this.content ? html`<p class="content" part="content">${this.content}</p>` : nothing}
      </div>
      <div class="actions" ?hidden=${!this._actions}><slot @slotchange=${(e: Event) => { this._actions = (e.target as HTMLSlotElement).assignedNodes().some((n) => n.nodeType === 1 || !!n.textContent?.trim()); }}></slot></div>
    </div>`;
  }
}

if (!customElements.get('pf-empty-state')) customElements.define('pf-empty-state', PfEmptyState);

declare global {
  interface HTMLElementTagNameMap {
    'pf-empty-state': PfEmptyState;
  }
}
