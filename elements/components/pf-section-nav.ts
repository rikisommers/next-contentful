import { css, html } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { sectionNav } from './messages/section-nav';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...sectionNav };

export type SectionNavSide = 'left' | 'right';

/**
 * @category Navigation
 * @description A page's sections, self-contained: a rail of markers, one per section, the current
 * one lit as the page scrolls, that opens into a panel of links on hover, keyboard focus or a tap.
 * The links are the tag's content (`<a href="#id">`), so they are in the server HTML; the element
 * marks the current one `aria-current="location"`. It isn't positioned: the page places it.
 * @slot - The links, one `<a href="#id">` per section, in page order.
 * @prop label - Names the navigation and the rail's button (default "Sections").
 * @prop side - The edge the rail sits on, `right` (default) or `left`; the panel opens away from it.
 * @prop open - Whether the panel is open (hover and focus open it too; hover closes a moment after the pointer leaves).
 * @prop offset - Where on the screen a section becomes current, as a fraction of its height from the top (default 0.35).
 * @fires pf-change - The current section changed; `detail.id` ('' before the first).
 * @csspart nav
 * @csspart toggle
 * @csspart marker
 * @csspart panel
 */
export class PfSectionNav extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    label: {},
    side: { reflect: true },
    open: { type: Boolean, reflect: true },
    offset: { type: Number },
    current: { state: true },
    count: { state: true },
  };
  declare label: string | undefined;
  declare side: SectionNavSide;
  declare open: boolean;
  declare offset: number;
  declare current: number;
  declare count: number;

  static override styles = css`
    :host {
      --_gap: var(--pf-section-nav-gap, 0.5rem);
      --_bg: var(--pf-section-nav-bg, var(--token-surface-0, var(--surface2, Canvas)));
      --_fg: var(--pf-section-nav-fg, var(--token-text-foreground, var(--text-color, CanvasText)));
      --_accent: var(--pf-section-nav-accent, var(--token-text-active, var(--text-accent, currentColor)));
      /* Markers in the text colour, faded, so they read on any background. The rail has no background of its own. */
      --_marker: var(--pf-section-nav-marker, color-mix(in srgb, var(--_fg) 45%, transparent));
      --_rail: var(--pf-section-nav-rail, transparent);
      --_speed: var(--duration-fast, 0.2s);
      --_ease: var(--ease-out-cubic, ease-out);
      display: block;
      position: relative;
      color: var(--_fg);
    }
    nav {
      display: flex;
      align-items: center;
    }
    :host([side='left']) nav {
      flex-direction: row-reverse;
    }
    button {
      all: unset;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.625rem;
      padding: 0.875rem 0.625rem;
      border-radius: 999px;
      background: var(--_rail);
      cursor: pointer;
    }
    :host([side='left']) button {
      align-items: flex-start;
    }
    button:focus-visible {
      outline: 2px solid var(--_accent);
      outline-offset: 2px;
    }
    .marker {
      display: block;
      width: 0.75rem;
      height: 3px;
      border-radius: 2px;
      background: var(--_marker);
      transition: width var(--_speed) var(--_ease), background-color var(--_speed) var(--_ease);
    }
    .marker[data-current] {
      width: 1.5rem;
      background: var(--_accent);
    }
    .panel {
      position: absolute;
      top: 50%;
      right: calc(100% + var(--_gap));
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
      min-width: 10rem;
      max-width: 18rem;
      max-height: 80vh;
      overflow-y: auto;
      padding: 0.5rem;
      border-radius: 0.5rem;
      background: var(--_bg);
      box-shadow: 0 10px 30px -10px rgb(0 0 0 / 0.35);
      opacity: 0;
      pointer-events: none;
      transform: translate(0.5rem, -50%) scale(0.96);
      transform-origin: right center;
      transition: opacity var(--_speed) var(--_ease), transform var(--_speed) var(--_ease);
    }
    :host([side='left']) .panel {
      right: auto;
      left: calc(100% + var(--_gap));
      transform: translate(-0.5rem, -50%) scale(0.96);
      transform-origin: left center;
    }
    :host([open]) .panel,
    :host(:focus-within) .panel {
      opacity: 1;
      pointer-events: auto;
      transform: translate(0, -50%);
    }
    :host([data-hover]) .panel {
      opacity: 1;
      pointer-events: auto;
      transform: translate(0, -50%);
    }
    /* Covers the gap between the panel and the rail, so the pointer stays over the element on its way across. */
    .panel::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: 100%;
      width: calc(var(--_gap) + 0.25rem);
    }
    :host([side='left']) .panel::after {
      left: auto;
      right: 100%;
    }
    ::slotted(a) {
      display: block;
      padding: 0.25rem 0.5rem;
      border-radius: 0.375rem;
      color: inherit;
      font-size: 0.875rem;
      line-height: 1.4;
      text-decoration: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: background-color var(--_speed) var(--_ease), color var(--_speed) var(--_ease);
    }
    ::slotted(a:hover),
    ::slotted(a:focus-visible) {
      background: var(--token-surface-background, var(--body-background-color, transparent));
    }
    ::slotted(a:focus-visible) {
      outline: 2px solid var(--_accent);
      outline-offset: -2px;
    }
    ::slotted(a[aria-current]) {
      color: var(--_accent);
      background: color-mix(in srgb, var(--_accent) 18%, transparent);
    }
    @media (prefers-reduced-motion: reduce) {
      .marker,
      .panel,
      ::slotted(a) {
        transition: none;
      }
    }
  `;

  #links: HTMLAnchorElement[] = [];
  #frame = 0;
  #leaveTimer: ReturnType<typeof setTimeout> | null = null;

  /** How long the panel stays open after the pointer leaves, so a diagonal move to the links doesn't drop it. */
  static closeDelay = 300;

  constructor() {
    super();
    this.side = 'right';
    this.open = false;
    this.offset = 0.35;
    this.current = -1;
    this.count = 0;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('scroll', this.#schedule, { passive: true });
    window.addEventListener('resize', this.#schedule, { passive: true });
    document.addEventListener('pointerdown', this.#onOutside);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('click', this.#onClick);
    this.addEventListener('pointerenter', this.#onPointerEnter);
    this.addEventListener('pointerleave', this.#onPointerLeave);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('scroll', this.#schedule);
    window.removeEventListener('resize', this.#schedule);
    document.removeEventListener('pointerdown', this.#onOutside);
    this.removeEventListener('keydown', this.#onKeyDown);
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('pointerenter', this.#onPointerEnter);
    this.removeEventListener('pointerleave', this.#onPointerLeave);
    cancelAnimationFrame(this.#frame);
    this.#setHover(false);
  }

  protected override firstUpdated(): void {
    this.#readLinks();
  }

  /** The links' targets, in order (`null` where the id isn't on the page). */
  get #targets(): (HTMLElement | null)[] {
    return this.#links.map((link) => {
      const id = decodeURIComponent(link.hash.slice(1));
      return id ? this.ownerDocument.getElementById(id) : null;
    });
  }

  #readLinks = (): void => {
    this.#links = [...this.querySelectorAll<HTMLAnchorElement>(':scope > a[href^="#"]')];
    this.count = this.#links.length;
    this.current = -1;
    this.#measure();
  };

  #schedule = (): void => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#measure();
    });
  };

  /** The current section: the last one whose top has passed the offset line. */
  #measure(): void {
    const line = window.innerHeight * (Number.isFinite(this.offset) ? this.offset : 0.35);
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = -1;
    this.#targets.forEach((target, i) => {
      if (!target) return;
      const top = target.getBoundingClientRect().top;
      // At the end of the page a short last section can't reach the line: it counts once in view.
      if (top <= line || (atEnd && top < window.innerHeight)) current = i;
    });
    if (current === this.current) return;
    this.current = current;
    this.#links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const id = current >= 0 ? decodeURIComponent(this.#links[current].hash.slice(1)) : '';
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { id }, bubbles: true, composed: true }));
  }

  #setHover(on: boolean): void {
    if (this.#leaveTimer) clearTimeout(this.#leaveTimer);
    this.#leaveTimer = null;
    this.toggleAttribute('data-hover', on);
  }

  // Touch has no hover: a tap on the rail toggles `open` instead.
  #onPointerEnter = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') this.#setHover(true);
  };

  #onPointerLeave = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || !this.hasAttribute('data-hover')) return;
    if (this.#leaveTimer) clearTimeout(this.#leaveTimer);
    this.#leaveTimer = setTimeout(() => this.#setHover(false), PfSectionNav.closeDelay);
  };

  #onClick = (event: Event): void => {
    const link = (event.target as Element | null)?.closest?.('a');
    if (link && this.#links.includes(link as HTMLAnchorElement)) this.open = false;
  };

  #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !(this.open || this.hasAttribute('data-hover') || this.matches(':focus-within'))) return;
    this.open = false;
    this.#setHover(false);
    this.renderRoot.querySelector<HTMLButtonElement>('button')?.focus();
  };

  #onOutside = (event: PointerEvent): void => {
    if (this.open && !event.composedPath().includes(this)) this.open = false;
  };

  #toggle(): void {
    this.open = !this.open;
  }

  protected override render() {
    return html`<nav part="nav" aria-label=${(this.label ?? this.#i18n.t.sections)}>
      <button
        part="toggle"
        type="button"
        aria-label=${(this.label ?? this.#i18n.t.sections)}
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-controls="panel"
        @click=${this.#toggle}
      >
        ${Array.from(
          { length: this.count },
          (_, i) => html`<span part="marker" class="marker" ?data-current=${i === this.current}></span>`,
        )}
      </button>
      <div part="panel" class="panel" id="panel"><slot @slotchange=${this.#readLinks}></slot></div>
    </nav>`;
  }
}

if (!customElements.get('pf-section-nav')) customElements.define('pf-section-nav', PfSectionNav);

declare global {
  interface HTMLElementTagNameMap {
    'pf-section-nav': PfSectionNav;
  }
}
