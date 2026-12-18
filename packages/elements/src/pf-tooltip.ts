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
 * @prop offset - The gap to the trigger in px (default 8).
 * @prop persist-on-click - Stays open when the trigger is pressed (a "Copied" message that
 *   replaces the content, say); hovering away, blur and Esc still close it.
 * @prop id - Elements anywhere with `data-tooltip="<id>"` are triggers too: hovering or focusing
 *   one shows the tooltip beside it, and each is described by it.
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
    offset: { type: Number },
    persistOnClick: { type: Boolean, attribute: 'persist-on-click' },
  };
  declare position: Side;
  declare align: Align;
  declare delay: number;
  declare disabled: boolean;
  declare open: boolean;
  declare offset: number;
  declare persistOnClick: boolean;

  static override styles = css`
    :host { display: inline-block; }
    /* inline-flex: no line-box strut, so the gap is measured from the trigger itself. */
    .anchor { display: inline-flex; anchor-name: --pf-tooltip-trigger; }
    .tip {
      position-anchor: --pf-tooltip-trigger;
      position-area: top;
      position-try-fallbacks: flip-block;
      inset: auto;
      margin: var(--_offset, ${GAP}px);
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
  /** The triggers described, and what #describe added to each, to take off again. */
  #added = new Map<HTMLElement, { id?: string; description?: boolean }>();
  /** The `data-tooltip` trigger the tooltip is showing beside, if any. */
  #active: HTMLElement | undefined;
  readonly #id = `pf-tooltip-${++uid}`;

  constructor() {
    super();
    this.position = 'top';
    this.align = 'center';
    this.delay = 0;
    this.disabled = false;
    this.open = false;
    this.offset = GAP;
    this.persistOnClick = false;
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
    const doc = this.ownerDocument;
    doc.addEventListener('pointerover', this.#onExternalEnter);
    doc.addEventListener('pointerout', this.#onExternalLeave);
    doc.addEventListener('pointerdown', this.#onExternalPress);
    doc.addEventListener('focusin', this.#onExternalFocus);
    doc.addEventListener('focusout', this.#onExternalBlur);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#clear();
    this.#unlisten();
    this.#undescribe();
    const doc = this.ownerDocument;
    doc.removeEventListener('pointerover', this.#onExternalEnter);
    doc.removeEventListener('pointerout', this.#onExternalLeave);
    doc.removeEventListener('pointerdown', this.#onExternalPress);
    doc.removeEventListener('focusin', this.#onExternalFocus);
    doc.removeEventListener('focusout', this.#onExternalBlur);
  }

  /** The `data-tooltip="<id>"` elements in the page. */
  #externals(): HTMLElement[] {
    if (!this.id) return [];
    return [...this.ownerDocument.querySelectorAll<HTMLElement>(`[data-tooltip="${CSS.escape(this.id)}"]`)];
  }

  /** The `data-tooltip` trigger an event came from. */
  #externalOf(target: EventTarget | null): HTMLElement | undefined {
    if (!this.id || !(target instanceof Element)) return undefined;
    return target.closest<HTMLElement>(`[data-tooltip="${CSS.escape(this.id)}"]`) ?? undefined;
  }

  #onExternalEnter = (event: PointerEvent): void => {
    const trigger = this.#externalOf(event.target);
    if (!trigger || event.pointerType === 'touch' || trigger.contains(event.relatedTarget as Node | null)) return;
    this.#clear();
    if (this.disabled) return;
    if (this.open && this.#active !== trigger) this.hide();
    this.#active = trigger;
    this.#describe();
    if (this.delay > 0) this.#timer = setTimeout(() => this.show(), this.delay);
    else this.show();
  };

  #onExternalLeave = (event: PointerEvent): void => {
    const trigger = this.#externalOf(event.target);
    if (!trigger || event.pointerType === 'touch' || trigger.contains(event.relatedTarget as Node | null) || this.#within(event.relatedTarget)) return;
    this.#clear();
    this.#timer = setTimeout(() => this.hide(), CLOSE_DELAY);
  };

  #onExternalPress = (event: PointerEvent): void => {
    if (this.#externalOf(event.target) && !this.persistOnClick) this.hide();
  };

  #onExternalFocus = (event: FocusEvent): void => {
    const trigger = this.#externalOf(event.target);
    if (!trigger || this.disabled) return;
    const focused = (event.composedPath()[0] as Element | undefined) ?? trigger;
    if (!safeMatches(focused, ':focus-visible')) return;
    if (this.open && this.#active !== trigger) this.hide();
    this.#active = trigger;
    this.#describe();
    this.show();
  };

  #onExternalBlur = (event: FocusEvent): void => {
    const trigger = this.#externalOf(event.target);
    if (trigger && trigger === this.#active && !trigger.contains(event.relatedTarget as Node | null) && !this.#within(event.relatedTarget)) this.hide();
  };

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
    if (!this.open) {
      this.#active = undefined;
      return;
    }
    const tip = this.#tip;
    if (tip && safeMatches(tip, ':popover-open')) tip.hidePopover?.();
    this.#setOpen(false);
    // Placed beside a data-tooltip trigger by script: hand placement back to CSS.
    if (this.#active && tip && hasAnchorPositioning()) {
      for (const prop of ['position', 'margin', 'inset', 'left', 'top', 'position-area']) tip.style.removeProperty(prop);
    }
    this.#active = undefined;
  }

  #setOpen(open: boolean): void {
    this.open = open;
    if (open) {
      document.addEventListener('keydown', this.#onKey, true);
      // A data-tooltip trigger is outside the shadow tree, so the CSS anchor can't reach it.
      if (!hasAnchorPositioning() || this.#active) {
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
    if (this.#active?.contains(event.relatedTarget as Node | null)) return;
    this.#clear();
    // A moment to cross the gap onto the tooltip (it can be hovered).
    this.#timer = setTimeout(() => this.hide(), CLOSE_DELAY);
  };

  /** Pressing the trigger acts on it; the tooltip gets out of the way. */
  #onPress = (): void => {
    if (!this.persistOnClick) this.hide();
  };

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
    if (!this.#within(event.relatedTarget) && !this.#active?.contains(event.relatedTarget as Node | null)) this.hide();
  };

  /** Esc closes it first, before an enclosing dialog or panel sees the key. */
  #onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  };

  /** Points the triggers (the slotted one and any `data-tooltip` ones) at the tooltip's content (in the page, so the reference resolves). */
  #describe(): void {
    const triggers = [this.#trigger, ...this.#externals()].filter((t): t is HTMLElement => !!t);
    for (const [el] of this.#added) if (!triggers.includes(el)) this.#undescribeOne(el);
    const content = [...this.children].find((el) => !el.hasAttribute('slot')) as HTMLElement | undefined;
    if (content && !content.id) content.id = this.#id;
    const text = content
      ? ''
      : [...this.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    for (const trigger of triggers) {
      if (this.#added.has(trigger)) continue;
      const added: { id?: string; description?: boolean } = {};
      if (content) {
        const ids = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
        if (!ids.includes(content.id)) {
          trigger.setAttribute('aria-describedby', [...ids, content.id].join(' '));
          added.id = content.id;
        }
      } else if (text && !trigger.hasAttribute('aria-description')) {
        trigger.setAttribute('aria-description', text);
        added.description = true;
      }
      this.#added.set(trigger, added);
    }
  }

  #undescribeOne(trigger: HTMLElement): void {
    const added = this.#added.get(trigger);
    if (!added) return;
    if (added.id) {
      const ids = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== added.id);
      if (ids.length) trigger.setAttribute('aria-describedby', ids.join(' '));
      else trigger.removeAttribute('aria-describedby');
    }
    if (added.description) trigger.removeAttribute('aria-description');
    this.#added.delete(trigger);
  }

  #undescribe(): void {
    for (const [el] of [...this.#added]) this.#undescribeOne(el);
  }

  #place = (): void => {
    const anchor = this.#active ?? this.renderRoot?.querySelector('.anchor');
    const tip = this.#tip;
    if (!anchor || !tip) return;
    if (this.#active) {
      // Out of the CSS anchor's area first, so it is measured at its own size.
      tip.style.setProperty('position-area', 'none');
      Object.assign(tip.style, { position: 'fixed', inset: 'auto', margin: '0' });
    }
    placePanel(anchor, tip, this.position, this.align, Number.isFinite(this.offset) ? this.offset : GAP);
  };

  #onToggle = (event: Event): void => {
    // Closed by the browser (Esc in a hint popover, another hint opening).
    if ((event as ToggleEvent).newState === 'closed' && this.open) this.#setOpen(false);
  };

  protected override render() {
    return html`
      <span class="anchor" part="trigger"><slot name="trigger" @slotchange=${this.#syncDescription}></slot></span>
      <div class="tip" part="tooltip" popover=${this.persistOnClick ? 'manual' : 'hint'} role="tooltip"
        style=${`--_offset: ${Number.isFinite(this.offset) ? this.offset : GAP}px`} @toggle=${this.#onToggle}><slot @slotchange=${this.#syncDescription}></slot></div>
    `;
  }
}

if (!customElements.get('pf-tooltip')) customElements.define('pf-tooltip', PfTooltip);

declare global {
  interface HTMLElementTagNameMap {
    'pf-tooltip': PfTooltip;
  }
}
