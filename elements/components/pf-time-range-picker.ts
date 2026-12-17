import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel, safeMatches } from './place';
import {
  DEFAULT_PRESETS,
  formatRange,
  fromLocalInput,
  intervalValue,
  isPreset,
  presetLabel,
  rangeError,
  resolveRange,
  toLocalInput,
  valueLabel,
  type TimePreset,
  type TimeRange,
} from './time-range';
import { groupCorners, groupCornersReset } from './group-corners';

const GAP = 4;

/**
 * @category Forms
 * @description A time range picker, self-contained: a button showing the range, and a panel with
 * relative presets ("Last 24 hours", "Today") and a custom range (From and To, native date and time
 * fields). The page writes the presets as `<option>`s (value a duration such as `15m`, `24h`, `7d`,
 * `2w`, or `today`, `yesterday`), so they are in the server HTML; without any, the common ones are
 * offered. The value is the preset (`24h`) or the absolute range as an ISO 8601 interval of local
 * times (`2026-12-01T09:00/2026-12-02T17:00`). Form-associated.
 *
 * Keyboard: the button opens the panel; Up and Down move through the presets; Enter or a click
 * chooses one; the custom range is applied with Apply (or Enter in its fields); Esc closes and focus
 * returns to the button.
 * @slot - `<option>`s, the presets (`selected` marks the initial one). Not rendered.
 * @prop label - The visible label (names the button); `hide-label` keeps it for screen readers only.
 * @prop value - A preset (`24h`) or `start/end` local times.
 * @prop min, max - The earliest start and the latest end of a custom range (`datetime-local` values).
 * @prop no-custom - Presets only.
 * @prop name, disabled - As on a form field.
 * @event pf-change - A range was chosen: `{ value, start, end, label }` (start and end as ISO strings, resolved now). Bubbles.
 * @csspart label, trigger, panel, presets, preset, custom, input, apply, summary
 */
export class PfTimeRangePicker extends PfComponent {
  static formAssociated = true;

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    value: { type: String, reflect: true },
    min: { type: String },
    max: { type: String },
    noCustom: { type: Boolean, attribute: 'no-custom', reflect: true },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    _open: { state: true },
    _from: { state: true },
    _to: { state: true },
    _tried: { state: true },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare value: string;
  declare min: string | undefined;
  declare max: string | undefined;
  declare noCustom: boolean;
  declare name: string | undefined;
  declare disabled: boolean;
  declare _open: boolean;
  /** The custom fields' values while editing. */
  declare _from: string;
  declare _to: string;
  /** Apply was pressed with an invalid range: show the error. */
  declare _tried: boolean;

  static override styles = [css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: inline-flex; flex-direction: column; font-size: 0.875rem; max-width: 100%; }
    :host([disabled]) { opacity: 0.5; pointer-events: none; }
    .label { display: block; font-weight: 500; margin-bottom: 0.25rem; }
    :host([hide-label]) .label, .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    .trigger {
      flex-grow: 1;
      anchor-name: --pf-time-range-trigger;
      align-items: center;
      background: var(--pf-field-bg, var(--token-input-background, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, var(--token-surface-background, var(--body-background-color, transparent)))));
      border: 1px solid var(--token-input-border-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent));
      ${groupCorners('var(--token-input-radius, 0.375rem)')}
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.5rem;
      max-width: 100%;
      min-height: 2.125rem;
      padding: 0.25rem 0.625rem;
      text-align: start;
    }
    .trigger:focus-visible { border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); outline: 1px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .trigger .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    svg { flex: none; height: 1rem; width: 1rem; }
    .chevron { margin-left: auto; transition: rotate var(--duration-fast, 0.2s); }
    :host([open]) .chevron { rotate: 180deg; }
    .panel {
      position-anchor: --pf-time-range-trigger;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
      inset: auto;
      margin: ${GAP}px 0;
      box-sizing: border-box;
      max-height: calc(100vh - 2rem);
      max-width: calc(100vw - 2rem);
      width: max-content;
      overflow: auto;
      padding: 0;
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 15%, transparent);
      border-radius: 0.5rem;
      background: var(--token-surface-1, var(--surface1, #fff));
      color: var(--token-text-foreground, var(--text-color, #111));
      box-shadow: var(--token-shadow-lg, 0 0.5rem 1.5rem rgb(0 0 0 / 0.15));
      font: inherit;
      font-size: 0.875rem;
    }
    .body { display: flex; }
    .presets { display: flex; flex-direction: column; min-width: 10rem; padding: 0.375rem; }
    .heading { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; font-weight: 500; margin: 0; padding: 0.375rem 0.5rem; }
    .preset {
      background: none;
      border: 0;
      border-radius: 0.25rem;
      color: inherit;
      cursor: pointer;
      font: inherit;
      padding: 0.375rem 0.5rem;
      text-align: start;
    }
    .preset:hover { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent); }
    .preset[aria-pressed='true'] { background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 20%, transparent); font-weight: 600; }
    .preset:focus-visible, input:focus-visible, .apply:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: -2px; }
    .custom {
      border-left: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent);
      display: flex;
      flex: 0 0 15rem;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.375rem 0.75rem 0.75rem;
    }
    .field { display: flex; flex-direction: column; gap: 0.25rem; }
    input {
      background: var(--pf-field-bg, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 6%, transparent));
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 20%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      color-scheme: inherit;
      font: inherit;
      padding: 0.3125rem 0.5rem;
    }
    input[aria-invalid='true'] { border-color: var(--pf-time-range-error, #dc2626); }
    .error { color: var(--pf-time-range-error, #dc2626); font-size: 0.75rem; margin: 0; }
    .apply {
      align-self: flex-end;
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      border: 0;
      border-radius: 0.375rem;
      color: var(--token-color-brand-primary-foreground, var(--text-on-accent, #fff));
      cursor: pointer;
      font: inherit;
      font-weight: 500;
      padding: 0.375rem 0.875rem;
    }
    .summary {
      border-top: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent);
      color: var(--token-text-muted, var(--subtext-color, inherit));
      font-size: 0.75rem;
      margin: 0;
      padding: 0.5rem 0.75rem;
    }
    /* Narrow screens: the custom range under the presets, the presets in two columns. */
    @media (max-width: 34rem) {
      .body { flex-direction: column; }
      .presets { display: grid; grid-template-columns: 1fr 1fr; }
      .presets .heading { grid-column: 1 / -1; }
      .custom { border-left: 0; border-top: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); flex: none; }
    }
    @media (prefers-reduced-motion: reduce) { .chevron { transition: none; } }
  `, groupCornersReset];

  #internals: ElementInternals | undefined;
  #observer: MutationObserver | null = null;
  #presets: TimePreset[] = [];
  #initialised = false;
  #fromDefaults = false;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.value = '';
    this.noCustom = false;
    this.disabled = false;
    this._open = false;
    this._from = '';
    this._to = '';
    this._tried = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The presets, from the page's `<option>`s or the defaults. */
  get presets(): TimePreset[] {
    return this.#presets;
  }

  /** The chosen range, resolved now (a preset ends at this moment). */
  get range(): TimeRange | null {
    return resolveRange(this.value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'label', 'selected'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#unfollow();
  }

  #read(): void {
    const options = [...this.querySelectorAll<HTMLOptionElement>(':scope > option')];
    const presets = options
      .map((o) => {
        const value = (o.getAttribute('value') ?? o.textContent ?? '').trim();
        const text = (o.getAttribute('label') ?? o.textContent ?? '').trim();
        return { value, label: text || presetLabel(value), selected: o.hasAttribute('selected') };
      })
      .filter((p) => isPreset(p.value));
    this.#presets = (presets.length ? presets : DEFAULT_PRESETS.map((value) => ({ value, label: presetLabel(value), selected: false })))
      .map(({ value, label }) => ({ value, label }));
    // The parser may connect the element before its options arrive: until some do, a default preset
    // stands in, and the first read that finds options takes the initial choice from them.
    if (!this.#initialised && (presets.length || !this.value || this.#fromDefaults)) {
      const pick = presets.find((p) => p.selected)?.value ?? this.#presets[0]?.value ?? '';
      if (!this.value || !resolveRange(this.value) || this.#fromDefaults) this.value = pick;
      this.#fromDefaults = !presets.length && this.value === pick;
      if (presets.length) this.#initialised = true;
    }
    this.requestUpdate();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('value') || changed.has('name')) this.#internals?.setFormValue?.(this.name && this.value ? this.value : null);
    if (changed.has('_open')) {
      this.toggleAttribute('open', this._open);
      if (!this._open) this.#unfollow();
    }
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? this.querySelector<HTMLOptionElement>(':scope > option[selected]')?.value ?? this.#presets[0]?.value ?? '';
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  get #panel(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }

  get #trigger(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.trigger') ?? null;
  }

  /** Opens the panel, with the custom fields set to the current range. */
  show(): void {
    if (this.disabled || this._open) return;
    const range = this.range;
    this._from = range ? toLocalInput(range.start) : '';
    this._to = range ? toLocalInput(range.end) : '';
    this._tried = false;
    this._open = true;
    void this.updateComplete.then(() => {
      const panel = this.#panel;
      if (!panel) return;
      if (!safeMatches(panel, ':popover-open')) panel.showPopover?.();
      if (!hasAnchorPositioning()) this.#follow();
      const focus = panel.querySelector<HTMLElement>('.preset[aria-pressed="true"]') ?? panel.querySelector<HTMLElement>(isPreset(this.value) ? '.preset' : '#from');
      focus?.focus();
    });
  }

  /** Closes the panel; `focus` returns focus to the button. */
  hide(focus = true): void {
    if (!this._open) return;
    this._open = false;
    const panel = this.#panel;
    // Hiding a popover that isn't showing does nothing.
    panel?.hidePopover?.();
    if (focus) this.#trigger?.focus();
  }

  /** The panel closed by itself (light dismiss, Esc). */
  #onToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === 'closed' && this._open) {
      this._open = false;
      this.#trigger?.focus();
    }
  };

  #follow(): void {
    this.#place();
    addEventListener('scroll', this.#place, { passive: true, capture: true });
    addEventListener('resize', this.#place, { passive: true });
  }

  #unfollow(): void {
    removeEventListener('scroll', this.#place, { capture: true });
    removeEventListener('resize', this.#place);
  }

  #place = (): void => {
    const trigger = this.#trigger;
    const panel = this.#panel;
    if (trigger && panel) placePanel(trigger, panel, 'bottom', 'start', GAP);
  };

  #choose(value: string): void {
    const range = resolveRange(value);
    if (!range) return;
    const changed = value !== this.value;
    this.value = value;
    this.hide();
    if (changed || !isPreset(value)) {
      this.dispatchEvent(new CustomEvent('pf-change', {
        detail: { value, start: range.start.toISOString(), end: range.end.toISOString(), label: valueLabel(value, this.#presets) },
        bubbles: true,
      }));
    }
  }

  get #error(): string | null {
    return rangeError(fromLocalInput(this._from), fromLocalInput(this._to), this.min ? fromLocalInput(this.min) : null, this.max ? fromLocalInput(this.max) : null);
  }

  #apply(): void {
    this._tried = true;
    const start = fromLocalInput(this._from);
    const end = fromLocalInput(this._to);
    if (this.#error || !start || !end) {
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    this.#choose(intervalValue({ start, end }));
  }

  #onPresetKey = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
    const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.preset')];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (at + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
    event.preventDefault();
  };

  protected override render() {
    const label = valueLabel(this.value, this.#presets);
    const range = this.range;
    const error = this._tried ? this.#error : null;
    // Which field the error is about: a missing or too early start is the From field's, the rest the To field's.
    const fromBad = !!error && (error === 'Enter a start.' || error.startsWith("The start can't"));
    const toBad = !!error && !fromBad;
    return html`
      ${this.label ? html`<span class="label" part="label" id="label">${this.label}</span>` : nothing}
      <button class="trigger" part="trigger" type="button" aria-haspopup="dialog" aria-expanded=${String(this._open)}
        aria-labelledby=${this.label ? 'label value' : 'value'} ?disabled=${this.disabled}
        @click=${() => (this._open ? this.hide() : this.show())}>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.5V8l2.25 1.5"/></svg>
        <span class="text" id="value">${label || 'Choose a time range'}</span>
        <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      <div class="panel" part="panel" popover="auto" role="dialog" aria-label=${this.label || 'Time range'} @toggle=${this.#onToggle}>
        <div class="body">
          <div class="presets" part="presets" role="group" aria-labelledby="presets-heading" @keydown=${this.#onPresetKey}>
            <p class="heading" id="presets-heading">Relative</p>
            ${this.#presets.map((p) => html`<button class="preset" part="preset" type="button"
              aria-pressed=${String(p.value === this.value)} @click=${() => this.#choose(p.value)}>${p.label}</button>`)}
          </div>
          ${this.noCustom
            ? nothing
            : html`<form class="custom" part="custom" aria-labelledby="custom-heading" novalidate
                @submit=${(e: Event) => { e.preventDefault(); this.#apply(); }}>
                <p class="heading" id="custom-heading">Custom range</p>
                <label class="field"><span>From</span>
                  <input id="from" part="input" type="datetime-local" .value=${live(this._from)} min=${this.min ?? nothing} max=${this.max ?? nothing}
                    aria-invalid=${fromBad ? 'true' : nothing} aria-describedby=${fromBad ? 'error' : nothing}
                    @input=${(e: Event) => { e.stopPropagation(); this._from = (e.target as HTMLInputElement).value; }}
                    @change=${(e: Event) => e.stopPropagation()} /></label>
                <label class="field"><span>To</span>
                  <input id="to" part="input" type="datetime-local" .value=${live(this._to)} min=${this.min ?? nothing} max=${this.max ?? nothing}
                    aria-invalid=${toBad ? 'true' : nothing} aria-describedby=${toBad ? 'error' : nothing}
                    @input=${(e: Event) => { e.stopPropagation(); this._to = (e.target as HTMLInputElement).value; }}
                    @change=${(e: Event) => e.stopPropagation()} /></label>
                ${error ? html`<p class="error" id="error">${error}</p>` : nothing}
                <button class="apply" part="apply" type="submit">Apply</button>
              </form>`}
        </div>
        ${range ? html`<p class="summary" part="summary">${isPreset(this.value) ? `${label}: ` : ''}${formatRange(range)}</p>` : nothing}
      </div>`;
  }
}

if (!customElements.get('pf-time-range-picker')) customElements.define('pf-time-range-picker', PfTimeRangePicker);

declare global {
  interface HTMLElementTagNameMap {
    'pf-time-range-picker': PfTimeRangePicker;
  }
}
