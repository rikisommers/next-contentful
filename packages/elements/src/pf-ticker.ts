import { css, html } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { ticker } from './messages/ticker';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...ticker };

/**
 * @category Feedback
 * @description Text scrolling sideways in a loop, self-contained. The text is the tag's content,
 * so it is in the page's HTML (crawlers, no-JS) and read once by assistive technology; the element
 * draws the scrolling copies (hidden from assistive technology) and the pause button in shadow
 * DOM. Moving content that runs longer than five seconds needs a way to pause it (WCAG 2.2.2).
 * Pauses on hover, on focus, with the button and while off screen; stays still for reduced motion.
 * @slot - The text.
 * @prop speed - Seconds for one loop (default 20).
 * @prop repetitions - Copies of the text in each half of the loop: enough to fill the widest band (default 4).
 * @prop paused - Paused by its button. Reflected.
 * @event pf-toggle - The pause button changed `paused`; `detail` is `{ paused }`.
 * @cssprop --pf-ticker-separator - Between the copies (default "*").
 * @csspart track, item, toggle
 */
export class PfTicker extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    speed: { type: Number },
    repetitions: { type: Number },
    paused: { type: Boolean, reflect: true },
    _text: { state: true },
    _offscreen: { state: true },
  };
  declare speed: number;
  declare repetitions: number;
  declare paused: boolean;
  declare _text: string;
  declare _offscreen: boolean;

  static override styles = css`
    :host {
      position: relative;
      display: block;
      overflow: hidden;
    }
    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .track {
      display: flex;
      width: max-content;
      animation: scroll 20s linear infinite;
    }
    :host(:hover) .track,
    :host(:focus-within) .track,
    .track.paused {
      animation-play-state: paused;
    }
    .group { display: flex; flex: none; white-space: nowrap; }
    .item::after {
      content: var(--pf-ticker-separator, '*');
      padding-inline: 0.5em;
    }
    @keyframes scroll {
      to { transform: translateX(-50%); }
    }
    .toggle {
      position: absolute;
      inset-block-start: 50%;
      inset-inline-end: 0.5rem;
      translate: 0 -50%;
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      padding: 0;
      border: 1px solid var(--token-border-muted, var(--surface3, #ccc));
      border-radius: 50%;
      background: var(--token-surface-1, var(--surface1, #fff));
      color: var(--token-text-foreground, var(--text-color, #111));
      font-size: 1rem;
      line-height: 1;
      cursor: pointer;
    }
    .toggle:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    .toggle svg { width: 0.875rem; height: 0.875rem; }
    @media (prefers-reduced-motion: reduce) {
      .track { animation: none; }
      .toggle { display: none; } /* nothing moves, so there is nothing to pause */
    }
  `;

  #observer: IntersectionObserver | null = null;

  constructor() {
    super();
    this.speed = 20;
    this.repetitions = 4;
    this.paused = false;
    this._text = '';
    this._offscreen = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof IntersectionObserver === 'function') {
      this.#observer = new IntersectionObserver(([entry]) => (this._offscreen = !entry.isIntersecting));
      this.#observer.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = null;
  }

  protected override willUpdate(): void {
    if (!this.hasUpdated) this.#readText();
  }

  /** The copies follow the tag's text. */
  #readText = (): void => {
    this._text = (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  };

  #toggle = (): void => {
    this.paused = !this.paused;
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { paused: this.paused } }));
  };

  protected override render() {
    const count = Math.max(1, Math.floor(this.repetitions) || 1);
    const group = html`<span class="group">${Array.from({ length: count }, () => html`<span class="item" part="item">${this._text}</span>`)}</span>`;
    return html`
      <span class="label"><slot @slotchange=${this.#readText}></slot></span>
      <span class="track ${this.paused || this._offscreen ? 'paused' : ''}" part="track" aria-hidden="true"
        style="animation-duration: ${Number(this.speed) > 0 ? this.speed : 20}s">${group}${group}</span>
      <button class="toggle" part="toggle" type="button" aria-pressed=${this.paused ? 'true' : 'false'}
        aria-label=${this.#i18n.t.pauseTicker} @click=${this.#toggle}>
        ${this.paused
          ? html`<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" /></svg>`
          : html`<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>`}
      </button>
    `;
  }
}

if (!customElements.get('pf-ticker')) customElements.define('pf-ticker', PfTicker);

declare global {
  interface HTMLElementTagNameMap {
    'pf-ticker': PfTicker;
  }
}
