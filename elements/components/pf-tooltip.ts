import { css, html } from 'lit';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel, safeMatches, type Align, type Side } from './place';

/** Time for the pointer to cross from the trigger onto the tooltip before it closes. */
const CLOSE_DELAY = 100;
const GAP = 8;

let uid = 0;

/**
 * @category Overlays
 * @description A tooltip, self-contained: a short description of the element
 * in its `trigger` slot, shown while a mouse or pen rests on it or keyboard focus is on it. A
 * native `popover="hint"` in shadow DOM (the top layer, never closing other popovers), placed by
 * CSS anchor positioning or, where that is missing, by the element. It can be hovered, and Esc
 * closes it (WCAG 1.4.13). The tooltip's content stays in the page: the element points the
 * trigger's `aria-describedby` at it (or, for bare text, sets `aria-description`). It describes;
 * it never names: an icon-only trigger still needs its own `aria-label`.
 * @slot trigger - The element it describes: a native button or link (its `aria-describedby` must reach the focusable element, so not a `pf-button`, whose control is in shadow DOM).
 * @slot - The tooltip's content. Wrap it in an element (a `span`) so it can be referenced.
 * @prop position - `top` (default), `right`, `bottom` or `left`; flips when there is no room. Reflected.
 * @prop align - `center` (default), `start` or `end` along that side. Reflected.
 * @prop delay - Milliseconds before it opens (default 0).
 * @prop disabled - Never opens.
 * @prop open - Whether it is showing. Reflected; read-only in practice (hover and focus set it).
 * @event pf-toggle - It opened or closed; `detail.open`. Doesn't bubble.
 * @cssprop --pf-tooltip-max-width - Default 200px.
 * @cssprop --pf-tooltip-bg, --pf-tooltip-fg - Default: the text colour and its inverse.
 * @csspart trigger, tooltip
 */
export class PfTooltip extends PfComponent {
  static override properties = {
    position: { reflect: true },
    align: { reflect: true },
    delay: { type: Number },
    disabled: { type: Boolean },
    open: { type: Boolean, reflect: true },
  };
  declare position: Side;
  declare align: Align;
  declare delay: number;
  declare disabled: boolean;
  declare open: boolean;

  static override styles = css`
    :host { display: inline-block; }
    .anchor { display: inline-block; anchor-name: --pf-tooltip-trigger; }
    .tip {
      position-anchor: --pf-tooltip-trigger;
      position-area: top;
      position-try-fallbacks: flip-block;
      inset: auto;
      margin: ${GAP}px;
      width: max-content;
      max-width: min(var(--pf-tooltip-max-width, 200px), calc(100vw - 2rem));
      padding: 0.125rem 0.375rem;
      border: 0;
      border-radius: 0.375rem;
      background: var(--pf-tooltip-bg, var(--token-surface-overlay, color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 90%, transparent)));
      color: var(--pf-tooltip-fg, var(--token-text-inv, var(--body-background-color, #fff))); /* the page colour on the text colour */
      box-shadow: var(--token-shadow-2, 0 4px 6px -1px rgb(0 0 0 / 0.1));
      font: inherit;
      font-size: 0.75rem;
      line-height: 1.25;
      overflow-wrap: break-word;
      opacity: 0;
      transition:
        opacity var(--duration-fast, 0.2s) var(--ease-out-cubic, ease-out),
        overlay var(--duration-fast, 0.2s) allow-discrete,
        display var(--duration-fast, 0.2s) allow-discrete;
    }
    .tip:popover-open { opacity: 1; }
    @starting-style {
      .tip:popover-open { opacity: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tip { transition: none; }
    }
    :host([align='start']) .tip { position-area: top span-right; }
    :host([align='end']) .tip { position-area: top span-left; }
    :host([position='bottom']) .tip { position-area: bottom; }
    :host([position='bottom'][align='start']) .tip { position-area: bottom span-right; }
    :host([position='bottom'][align='end']) .tip { position-area: bottom span-left; }
    :host([position='right']) .tip { position-area: right; position-try-fallbacks: flip-inline; }
    :host([position='right'][align='start']) .tip { position-area: right span-bottom; }
    :host([position='right'][align='end']) .tip { position-area: right span-top; }
    :host([position='left']) .tip { position-area: left; position-try-fallbacks: flip-inline; }
    :host([position='left'][align='start']) .tip { position-area: left span-bottom; }
    :host([position='left'][align='end']) .tip { position-area: left span-top; }
  `;

  #timer: ReturnType<typeof setTimeout> | null = null;
  #described: HTMLElement | null = null;
  /** What #describe added to the trigger, to take off again. */
  #added: { id?: string; description?: boolean } = {};
  readonly #id = `pf-tooltip-${++uid}`;

  constructor() {
    super();
    this.position = 'top';
    this.align = 'center';
    this.delay = 0;
    this.disabled = false;
    this.open = false;
    this.addEventListener('pointerover', this.#onEnter);
    this.addEventListener('pointerout', this.#onLeave);
    this.addEventListener('pointerdown', this.#onPress);
    this.addEventListener('focusin', this.#onFocus);
    this.addEventListener('focusout', this.#onBlur);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Describe the trigger from the start, so it is announced with its description on first focus.
    this.updateComplete.then(this.#syncDescription);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#clear();
    this.#unlisten();
    this.#undescribe();
  }

  get #tip(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.tip');
  }

  get #trigger(): HTMLElement | undefined {
    return this.querySelector<HTMLElement>(':scope > [slot="trigger"]') ?? undefined;
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('disabled')) {
      if (this.disabled) this.hide();
      this.#syncDescription();
    }
  }

  /** The trigger is described while the tooltip can show: connected and not disabled. */
  #syncDescription = (): void => {
    if (this.isConnected && !this.disabled) this.#describe();
    else this.#undescribe();
  };

  /** Shows it now (no delay). */
  show(): void {
    this.#clear();
    if (this.disabled || this.open) return;
    this.#describe();
    this.#tip?.showPopover?.();
    this.#setOpen(true);
  }

  /** Hides it now. */
  hide(): void {
    this.#clear();
    if (!this.open) return;
    const tip = this.#tip;
    if (tip && safeMatches(tip, ':popover-open')) tip.hidePopover?.();
    this.#setOpen(false);
  }

  #setOpen(open: boolean): void {
    this.open = open;
    if (open) {
      document.addEventListener('keydown', this.#onKey, true);
      if (!hasAnchorPositioning()) {
        this.#place();
        addEventListener('scroll', this.#place, { passive: true, capture: true });
        addEventListener('resize', this.#place, { passive: true });
      }
    } else {
      this.#unlisten();
    }
    this.dispatchEvent(new CustomEvent('pf-toggle', { detail: { open } }));
  }

  #unlisten(): void {
    document.removeEventListener('keydown', this.#onKey, true);
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  #clear(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
  }

  #within(node: EventTarget | null): boolean {
    return node instanceof Node && (this.contains(node) || !!this.renderRoot?.contains(node));
  }

  #onEnter = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || this.#within(event.relatedTarget)) return;
    this.#clear();
    if (this.open || this.disabled) return;
    if (this.delay > 0) this.#timer = setTimeout(() => this.show(), this.delay);
    else this.show();
  };

  #onLeave = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || this.#within(event.relatedTarget)) return;
    this.#clear();
    // A moment to cross the gap onto the tooltip (it can be hovered).
    this.#timer = setTimeout(() => this.hide(), CLOSE_DELAY);
  };

  /** Pressing the trigger acts on it; the tooltip gets out of the way. */
  #onPress = (): void => this.hide();

  /** Keyboard focus only: focus a dialog or menu puts back on close isn't focus-visible. */
  #onFocus = (event: FocusEvent): void => {
    const target = event.target as Element;
    if (target === this.#trigger || this.#trigger?.contains(target)) {
      // The element that has focus, even inside the trigger's own shadow DOM.
      const focused = (event.composedPath()[0] as Element | undefined) ?? target;
      if (safeMatches(focused, ':focus-visible')) this.show();
    }
  };

  #onBlur = (event: FocusEvent): void => {
    if (!this.#within(event.relatedTarget)) this.hide();
  };

  /** Esc closes it first, before an enclosing dialog or panel sees the key. */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  };

  /** Points the trigger at the tooltip's content (in the page, so the reference resolves). */
  #describe(): void {
    const trigger = this.#trigger;
    if (!trigger) return;
    const content = [...this.children].find((el) => !el.hasAttribute('slot')) as HTMLElement | undefined;
    if (trigger !== this.#described) this.#undescribe();
    if (content) {
      if (!content.id) content.id = this.#id;
      const ids = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!ids.includes(content.id)) {
        trigger.setAttribute('aria-describedby', [...ids, content.id].join(' '));
        this.#added.id = content.id;
      }
    } else if (!trigger.hasAttribute('aria-description')) {
      const text = [...this.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
      if (text) {
        trigger.setAttribute('aria-description', text);
        this.#added.description = true;
      }
    }
    this.#described = trigger;
  }

  #undescribe(): void {
    const trigger = this.#described;
    if (!trigger) return;
    if (this.#added.id) {
      const ids = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== this.#added.id);
      if (ids.length) trigger.setAttribute('aria-describedby', ids.join(' '));
      else trigger.removeAttribute('aria-describedby');
    }
    if (this.#added.description) trigger.removeAttribute('aria-description');
    this.#added = {};
    this.#described = null;
  }

  #place = (): void => {
    const anchor = this.renderRoot?.querySelector('.anchor');
    const tip = this.#tip;
    if (anchor && tip) placePanel(anchor, tip, this.position, this.align, GAP);
  };

  #onToggle = (event: Event): void => {
    // Closed by the browser (Esc in a hint popover, another hint opening).
    if ((event as ToggleEvent).newState === 'closed' && this.open) this.#setOpen(false);
  };

  protected override render() {
    return html`
      <span class="anchor" part="trigger"><slot name="trigger" @slotchange=${this.#syncDescription}></slot></span>
      <div class="tip" part="tooltip" popover="hint" role="tooltip" @toggle=${this.#onToggle}><slot @slotchange=${this.#syncDescription}></slot></div>
    `;
  }
}

if (!customElements.get('pf-tooltip')) customElements.define('pf-tooltip', PfTooltip);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tooltip': PfTooltip;
  }
}
