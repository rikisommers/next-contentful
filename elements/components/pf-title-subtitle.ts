import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

/**
 * @category Utilities
 * @description Two lines: a title and a muted subtitle below it, each cut with an ellipsis (hover
 * shows a cut line whole). Give the text as attributes or as content (the title in the default slot,
 * the subtitle in `subtitle`), so it's in the server HTML. With `datetime`, it shows a moment: the
 * time on top and the date below, in the reader's locale. For a table cell or a compact list.
 * @prop text - The title.
 * @prop subtitle - The line below.
 * @prop datetime - An ISO date and time: shows the time over the date, in a `<time>`.
 * @prop locale - The locale for `datetime` (default the page's).
 * @slot - The title, after `text`.
 * @slot subtitle - The subtitle, after `subtitle`.
 * @csspart title, subtitle
 */
export class PfTitleSubtitle extends PfComponent {
  /** The property a `pf-table` column's value goes to, when the column draws its cells with this element. */
  static cellValue = 'text';

  /** What it shows, as text: a `pf-table` cell's value when the cell has no text of its own. */
  get textValue(): string {
    const moment = this.#moment();
    if (moment) return `${moment.date} ${moment.time}`;
    return [this.text, this.subtitle, this.textContent].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  static override properties = {
    text: { type: String },
    subtitle: { type: String },
    datetime: { type: String },
    locale: { type: String },
    _slotted: { state: true },
  };
  declare text: string | undefined;
  declare subtitle: string | undefined;
  declare datetime: string | undefined;
  declare locale: string | undefined;
  declare _slotted: boolean;

  constructor() {
    super();
    this._slotted = false;
  }

  static override styles = css`
    :host { display: inline-flex; flex-direction: column; justify-content: center; line-height: 1.35; max-width: 100%; min-width: 0; vertical-align: middle; }
    :host([hidden]) { display: none; }
    .title, .subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .title { color: var(--token-text-foreground, var(--text-color, inherit)); font-size: 0.875rem; }
    .subtitle { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; }
    .subtitle[hidden] { display: none; }
    time { display: contents; }
  `;

  #fullTitle = (event: MouseEvent): void => {
    const line = event.currentTarget as HTMLElement;
    line.title = line.scrollWidth > line.clientWidth ? (line.textContent ?? '').trim() || this.#slotText(line) : '';
  };

  #slotText(line: HTMLElement): string {
    const slot = line.querySelector('slot');
    return slot ? slot.assignedNodes({ flatten: true }).map((n) => n.textContent ?? '').join('').trim() : '';
  }

  #onSubtitle = (): void => {
    this._slotted = [...this.children].some((child) => child.slot === 'subtitle');
  };

  protected override firstUpdated(): void {
    this.#onSubtitle();
  }

  #moment(): { time: string; date: string; iso: string } | null {
    if (!this.datetime) return null;
    const when = new Date(this.datetime);
    if (Number.isNaN(when.getTime())) return null;
    const locale = this.locale || document.documentElement.lang || undefined;
    return {
      time: when.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: when.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }),
      iso: this.datetime,
    };
  }

  protected override render() {
    const moment = this.#moment();
    const lines = html`<span class="title" part="title" @mouseenter=${this.#fullTitle}>${moment ? moment.time : (this.text ?? nothing)}<slot></slot></span>
      <span class="subtitle" part="subtitle" ?hidden=${!moment && !this.subtitle && !this._slotted} @mouseenter=${this.#fullTitle}>${moment ? moment.date : (this.subtitle ?? nothing)}<slot name="subtitle" @slotchange=${this.#onSubtitle}></slot></span>`;
    return moment ? html`<time datetime=${moment.iso}>${lines}</time>` : lines;
  }
}

if (!customElements.get('pf-title-subtitle')) customElements.define('pf-title-subtitle', PfTitleSubtitle);

declare global {
  interface HTMLElementTagNameMap {
    'pf-title-subtitle': PfTitleSubtitle;
  }
}
