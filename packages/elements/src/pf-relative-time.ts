import { css, html, nothing } from 'lit';
import { PfComponent } from './component';
import { formatDateTime, formatTime, refreshAfter, type RelativeFormat } from './relative-time';

import { LocaleController } from './i18n';
/**
 * @category Feedback
 * @description A date said relative to now ("3 days ago"), self-contained, kept current while the
 * page is open. The tag's content is the fallback the server renders (an absolute date, ideally in
 * a `<time>`), so crawlers and pages without JavaScript read a real date; the element shows its
 * own `<time>` in shadow DOM instead, with the full date and time as its title. The language is
 * the nearest `lang` attribute.
 * @slot - The fallback text, shown until the element runs or when `datetime` can't be read.
 * @prop datetime - An ISO 8601 date or date and time (its value in a `pf-table` cell); from script also a `Date` or epoch milliseconds.
 * @prop updateInterval - Milliseconds between refreshes (`update-interval`); by default it picks one
 *   from the age (every 15 s within the hour, 5 min within the day, then hourly).
 * @prop format - `auto` (relative within `threshold` days, then the date; the default), `relative` or `date`.
 * @prop threshold - Days `auto` stays relative (default 30).
 * @prop showDate - The full date and time on a second, smaller line (`show-date`), as in a table cell.
 * @csspart time, date
 */
export class PfRelativeTime extends PfComponent {
  readonly #i18n = new LocaleController(this);
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'datetime';

  static override properties = {
    datetime: {},
    format: {},
    threshold: { type: Number },
    updateInterval: { type: Number, attribute: 'update-interval' },
    showDate: { type: Boolean, attribute: 'show-date', reflect: true },
  };
  declare datetime: string | number | Date;
  declare updateInterval: number | undefined;
  declare format: RelativeFormat;
  declare threshold: number;
  declare showDate: boolean;

  static override styles = css`
    :host { display: inline; }
    :host([show-date]) { display: inline-flex; flex-direction: column; line-height: 1.4; }
    .date { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75em; }
  `;

  #timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.datetime = '';
    this.format = 'auto';
    this.threshold = 30;
    this.showDate = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this.#onVisible);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this.#onVisible);
    this.#stop();
  }

  get #date(): Date | null {
    const own = this.datetime;
    const value = own instanceof Date || typeof own === 'number' ? own : own || this.querySelector('time')?.getAttribute('datetime') || '';
    const date = value === '' ? null : new Date(typeof value === 'string' && /^-?\d{5,}$/.test(value) ? Number(value) : value);
    return date && !Number.isNaN(date.getTime()) ? date : null;
  }

  get #locale(): string | undefined {
    return this.#i18n.lang;
  }

  #stop(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  /** Back in view: the text may be stale. */
  #onVisible = (): void => {
    if (document.visibilityState === 'visible') this.requestUpdate();
  };

  protected override updated(): void {
    this.#stop();
    const date = this.#date;
    if (!date || this.format === 'date' || document.visibilityState === 'hidden') return;
    const pinned = this.updateInterval && this.updateInterval > 0 ? this.updateInterval : 0;
    this.#timer = setTimeout(() => this.requestUpdate(), pinned || refreshAfter(date, new Date()) * 1000);
  }

  protected override render() {
    const date = this.#date;
    if (!date) return html`<slot></slot>`;
    const locale = this.#locale;
    return html`<time part="time" datetime=${date.toISOString()} title=${this.showDate ? nothing : formatDateTime(date, locale)}>${formatTime(
      date,
      new Date(),
      this.format,
      Number.isFinite(this.threshold) ? this.threshold : 30,
      locale,
    )}</time>${this.showDate ? html`<span class="date" part="date">${formatDateTime(date, locale)}</span>` : nothing}`;
  }
}

if (!customElements.get('pf-relative-time')) customElements.define('pf-relative-time', PfRelativeTime);

declare global {
  interface HTMLElementTagNameMap {
    'pf-relative-time': PfRelativeTime;
  }
}
