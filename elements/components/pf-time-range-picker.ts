import { css, html, nothing, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { hasAnchorPositioning, placePanel, safeMatches } from './place';
import {
  DEFAULT_PRESETS,
  formatDate,
  formatRange,
  formatSeconds,
  fromLocalInput,
  intervalValue,
  isDateOnly,
  isPreset,
  parseDuration,
  presetLabel,
  rangeError,
  resolveRange,
  subtract,
  TIME_UNITS,
  toLocalInput,
  unitName,
  valueLabel,
  type TimePreset,
  type TimeRange,
  type TimeUnit,
} from './time-range';
import { groupCorners, groupCornersReset } from './group-corners';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { timeRange } from './messages/time-range';
import { timeRangePicker } from './messages/time-range-picker';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...timeRange, ...timeRangePicker };

/** Before a shortest range was set: relative ranges were at least 5 minutes, custom ones 1 minute. */
const RELATIVE_MIN_SECONDS = 300;
const CUSTOM_MIN_SECONDS = 60;
const DAY_MS = 86_400_000;

const GAP = 4;

/**
 * @category Form Controls
 * @description A time range picker, self-contained: a button showing the range, and a panel with
 * relative presets ("Last 24 hours", "Today") and a custom range (From and To, native date and time
 * fields). The page writes the presets as `<option>`s (value a duration such as `15m`, `24h`, `7d`,
 * `2w`, or `today`, `yesterday`), so they are in the server HTML; without any, the common ones are
 * offered. The value is the preset (`24h`) or the absolute range as an ISO 8601 interval of local
 * times (`2026-12-01T09:00/2026-12-02T17:00`). Form-associated.
 *
 * The panel also takes a relative range typed in ("Last 3 months"), and a custom range can end now
 * ("End is now": the value ends in `/now`) or be whole days (`date-only`). `range-limit` keeps ranges
 * within the last so many days and `min-seconds` sets the shortest; presets outside them aren't
 * offered. `variant="buttons"` shows the presets as a row of buttons beside a button for the custom
 * range. Hovering the button shows the range resolved now.
 *
 * Keyboard: the button opens the panel; Up and Down move through the presets; Enter or a click
 * chooses one; the relative and custom ranges are applied with their buttons (or Enter in their
 * fields); Esc closes and focus returns to the button.
 * @slot - `<option>`s, the presets (`selected` marks the initial one). Not rendered.
 * @prop label - The visible label (names the button); `hide-label` keeps it for screen readers only.
 * @prop value - A preset (`24h`) or `start/end` local times.
 * @prop min, max - The earliest start and the latest end of a custom range (`datetime-local` values).
 * @prop no-custom - Presets only.
 * @prop no-relative-input - No typed relative range.
 * @prop range-limit - Ranges reach back at most this many days (default 7; 0 for no limit) (presets longer aren't offered, `all` starts there).
 * @prop min-seconds - The shortest range (default 300 for relative ranges, 60 for custom ones).
 * @prop show-all-time - Adds "All time" (`all`) to the presets.
 * @prop error-message - Replaces the message for a typed relative range that can't be used.
 * @prop date-only - The custom range is whole days: date fields, the end day included.
 * @prop variant - `menu` (default: one button opening the panel) or `buttons` (the presets in a row, and a button for the custom range).
 * @prop name, disabled - As on a form field.
 * @event pf-change - A range was chosen: `{ value, start, end, label }` (start and end as ISO strings, resolved now). Bubbles.
 * @csspart label, trigger, panel, presets, preset, custom, input, apply, summary
 */
export class PfTimeRangePicker extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    value: { type: String, reflect: true },
    min: { type: String },
    max: { type: String },
    noCustom: { type: Boolean, attribute: 'no-custom', reflect: true },
    noRelativeInput: { type: Boolean, attribute: 'no-relative-input' },
    rangeLimit: { type: Number, attribute: 'range-limit' },
    minSeconds: { type: Number, attribute: 'min-seconds' },
    showAllTime: { type: Boolean, attribute: 'show-all-time' },
    errorMessage: { type: String, attribute: 'error-message' },
    dateOnly: { type: Boolean, attribute: 'date-only', reflect: true },
    variant: { type: String, reflect: true },
    _amount: { state: true },
    _unit: { state: true },
    _relTried: { state: true },
    _lockEnd: { state: true },
    _customOnly: { state: true },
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
  declare noRelativeInput: boolean;
  declare rangeLimit: number | undefined;
  declare minSeconds: number | undefined;
  declare showAllTime: boolean;
  declare errorMessage: string | undefined;
  declare dateOnly: boolean;
  declare variant: 'menu' | 'buttons';
  /** The typed relative range while editing. */
  declare _amount: string;
  declare _unit: TimeUnit;
  declare _relTried: boolean;
  /** "End is now" is ticked. */
  declare _lockEnd: boolean;
  /** The panel shows only the custom range (the buttons variant's custom button). */
  declare _customOnly: boolean;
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
    .relative { border-top: 1px solid color-mix(in srgb, var(--text-color, currentColor) 12%, transparent); display: flex; flex-direction: column; gap: 0.25rem; margin-top: 0.375rem; padding-top: 0.25rem; }
    .row { align-items: center; display: flex; gap: 0.375rem; padding: 0 0.5rem 0.375rem; }
    #amount { width: 4rem; }
    select {
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, transparent));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      font: inherit;
      padding: 0.3125rem 0.375rem;
    }
    .relative .apply { align-self: auto; padding-inline: 0.625rem; }
    .relative .error { padding: 0 0.5rem 0.375rem; }
    .check { align-items: center; display: flex; gap: 0.375rem; }
    input:disabled { opacity: 0.5; }
    .segments { display: inline-flex; flex-wrap: wrap; }
    .segment {
      align-items: center;
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, var(--body-background-color, transparent)));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.375rem;
      margin-inline-start: -1px;
      min-height: 2.125rem;
      padding: 0.25rem 0.625rem;
    }
    .segment:first-child { border-radius: 0.375rem 0 0 0.375rem; margin-inline-start: 0; }
    .segment:last-child { border-radius: 0 0.375rem 0.375rem 0; }
    .segment[aria-pressed='true'] { background: color-mix(in srgb, var(--accent-pri, currentColor) 20%, transparent); font-weight: 600; position: relative; }
    .segment:focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: -2px; position: relative; z-index: 1; }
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
    this.noRelativeInput = false;
    this.showAllTime = false;
    this.rangeLimit = 7;
    this.dateOnly = false;
    this.variant = 'menu';
    this._amount = '1';
    this._unit = 'h';
    this._relTried = false;
    this._lockEnd = false;
    this._customOnly = false;
    this.disabled = false;
    this._open = false;
    this._from = '';
    this._to = '';
    this._tried = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  /** The presets offered: the page's `<option>`s or the defaults, within the range limit and shortest range, and "All time" if asked. */
  get presets(): TimePreset[] {
    const now = new Date();
    const earliest = this.#earliest(now);
    const shortest = this.minSeconds ?? RELATIVE_MIN_SECONDS;
    const shown = this.#presets.filter((p) => {
      const duration = parseDuration(p.value);
      if (!duration) return true;
      const start = subtract(now, duration.amount, duration.unit);
      return (now.getTime() - start.getTime()) / 1000 >= shortest && (!earliest || start >= earliest);
    });
    if (this.showAllTime && !shown.some((p) => p.value === 'all')) {
      shown.push({ value: 'all', label: this.rangeLimit ? format(this.#i18n.t.allTimeSince, { date: formatDate(earliest!, this.#i18n.lang) }) : this.#i18n.t.allTime });
    }
    return shown;
  }

  /** The earliest start allowed: `range-limit` days ago or `min`, whichever is later. */
  #earliest(now = new Date()): Date | null {
    const limit = this.rangeLimit && this.rangeLimit > 0 ? new Date(now.getTime() - this.rangeLimit * DAY_MS) : null;
    const min = this.min ? fromLocalInput(this.min) : null;
    if (limit && min) return limit > min ? limit : min;
    return limit ?? min;
  }

  /** The chosen range, resolved now (a preset ends at this moment). */
  get range(): TimeRange | null {
    return resolveRange(this.value, new Date(), this.#earliest());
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
        return { value, label: text || presetLabel(value, this.#i18n.t), selected: o.hasAttribute('selected') };
      })
      .filter((p) => isPreset(p.value));
    this.#presets = (presets.length ? presets : DEFAULT_PRESETS.map((value) => ({ value, label: presetLabel(value, this.#i18n.t), selected: false })))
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
  show(customOnly = false): void {
    if (this.disabled || this._open) return;
    const range = this.range;
    const custom = !!range && !isPreset(this.value);
    this._lockEnd = custom && this.value.endsWith('/now');
    if (this.dateOnly) {
      const lastDay = range ? new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate() - (custom && isDateOnly(this.value) ? 1 : 0)) : null;
      this._from = range ? toLocalInput(range.start).slice(0, 10) : '';
      this._to = lastDay ? toLocalInput(lastDay).slice(0, 10) : '';
    } else {
      this._from = range ? toLocalInput(range.start) : '';
      this._to = range ? toLocalInput(range.end) : '';
    }
    const duration = parseDuration(this.value);
    this._amount = String(duration?.amount ?? 1);
    this._unit = duration?.unit ?? 'h';
    this._tried = false;
    this._relTried = false;
    this._customOnly = customOnly;
    this._open = true;
    void this.updateComplete.then(() => {
      const panel = this.#panel;
      if (!panel) return;
      if (!safeMatches(panel, ':popover-open')) panel.showPopover?.();
      if (!hasAnchorPositioning()) this.#follow();
      const focus = this._customOnly ? panel.querySelector<HTMLElement>('#from')
        : panel.querySelector<HTMLElement>('.preset[aria-pressed="true"]') ?? panel.querySelector<HTMLElement>(isPreset(this.value) ? '.preset' : '#from');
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
    const range = resolveRange(value, new Date(), this.#earliest());
    if (!range) return;
    const changed = value !== this.value;
    this.value = value;
    this.hide();
    if (changed || !isPreset(value)) {
      this.dispatchEvent(new CustomEvent('pf-change', {
        detail: { value, start: range.start.toISOString(), end: range.end.toISOString(), label: valueLabel(value, this.presets, this.#i18n.lang, this.#i18n.t) },
        bubbles: true,
      }));
    }
  }

  /** The custom range's start and end as entered (a date-only end is the next midnight; "End is now" is now). */
  #custom(now = new Date()): { start: Date | null; end: Date | null } {
    const start = fromLocalInput(this._from);
    if (this._lockEnd) return { start, end: now };
    const to = fromLocalInput(this._to);
    const end = to && this.dateOnly ? new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1) : to;
    return { start, end };
  }

  get #error(): string | null {
    const { start, end } = this.#custom();
    return rangeError(start, end, this.#earliest(), this.max ? fromLocalInput(this.max) : null, this.minSeconds ?? CUSTOM_MIN_SECONDS, this.#i18n.t, this.#i18n.lang);
  }

  #apply(): void {
    this._tried = true;
    const { start, end } = this.#custom();
    if (this.#error || !start || !end) {
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const from = this.dateOnly ? this._from.slice(0, 10) : toLocalInput(start);
    if (this._lockEnd) this.#choose(`${from}/now`);
    else if (this.dateOnly) this.#choose(`${from}/${this._to.slice(0, 10)}`);
    else this.#choose(intervalValue({ start, end }));
  }

  /** Why the typed relative range can't be used, or null. */
  get #relError(): string | null {
    const amount = Number(this._amount);
    if (!Number.isInteger(amount) || amount < 1) return this.errorMessage || this.#i18n.t.wholeNumber;
    const now = new Date();
    const seconds = (now.getTime() - subtract(now, amount, this._unit).getTime()) / 1000;
    const shortest = this.minSeconds ?? RELATIVE_MIN_SECONDS;
    if (seconds < shortest) return this.errorMessage || format(this.#i18n.t.rangeAtLeast, { duration: formatSeconds(shortest, this.#i18n.t) });
    const earliest = this.#earliest(now);
    if (earliest && subtract(now, amount, this._unit) < earliest) {
      return this.errorMessage || (this.rangeLimit ? format(this.#i18n.t.rangeNoLonger, { duration: format(this.#i18n.t.amountUnit, { n: this.rangeLimit, unit: unitName('d', this.rangeLimit, this.#i18n.t) }) }) : format(this.#i18n.t.startNotBefore, { date: formatDate(earliest, this.#i18n.lang) }));
    }
    return null;
  }

  #applyRelative(): void {
    this._relTried = true;
    if (this.#relError) {
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('#amount')?.focus());
      return;
    }
    this.#choose(`${Number(this._amount)}${this._unit}`);
  }

  #onPresetKey = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
    const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.presets .preset')];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (at + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
    event.preventDefault();
  };

  /** The range resolved now, for the button's hover text. */
  #resolved(range: TimeRange | null): string {
    if (!range) return '';
    return isPreset(this.value) || this.value.endsWith('/now') ? format(this.#i18n.t.untilNow, { start: formatDate(range.start, this.#i18n.lang) }) : formatRange(range, this.#i18n.lang, isDateOnly(this.value));
  }

  #stop = (e: Event) => e.stopPropagation();

  #relative() {
    const error = this._relTried ? this.#relError : null;
    return html`<form class="relative" part="relative" aria-labelledby="relative-heading" novalidate
      @submit=${(e: Event) => { e.preventDefault(); this.#applyRelative(); }}>
      <p class="heading" id="relative-heading">${this.#i18n.t.last}</p>
      <div class="row">
        <input id="amount" part="input" type="number" min="1" step="1" inputmode="numeric" aria-label=${this.#i18n.t.amount} .value=${live(this._amount)}
          aria-invalid=${error ? 'true' : nothing} aria-describedby=${error ? 'relative-error' : nothing}
          @input=${(e: Event) => { this.#stop(e); this._amount = (e.target as HTMLInputElement).value; }} @change=${this.#stop} />
        <select id="unit" part="input" aria-label=${this.#i18n.t.unit} @change=${(e: Event) => { this.#stop(e); this._unit = (e.target as HTMLSelectElement).value as TimeUnit; }} @input=${this.#stop}>
          ${TIME_UNITS.map((unit) => html`<option value=${unit} ?selected=${unit === this._unit}>${unitName(unit, Number(this._amount), this.#i18n.t)}</option>`)}
        </select>
        <button class="apply" part="apply" type="submit">${this.#i18n.t.apply}</button>
      </div>
      ${error ? html`<p class="error" id="relative-error">${error}</p>` : nothing}
    </form>`;
  }

  #customForm() {
    const error = this._tried ? this.#error : null;
    // Which field the error is about: a missing or too early start is the From field's, the rest the To field's.
    const earliest = this.#earliest();
    const fromBad = !!error && (error === this.#i18n.t.enterStart || (!!earliest && error === format(this.#i18n.t.startNotBefore, { date: formatDate(earliest, this.#i18n.lang) })));
    const toBad = !!error && !fromBad;
    const type = this.dateOnly ? 'date' : 'datetime-local';
    const min = this.#earliest();
    const minText = min ? (this.dateOnly ? toLocalInput(min).slice(0, 10) : toLocalInput(min)) : undefined;
    const maxText = this.max ? (this.dateOnly ? this.max.slice(0, 10) : this.max) : undefined;
    return html`<form class="custom" part="custom" aria-labelledby="custom-heading" novalidate
      @submit=${(e: Event) => { e.preventDefault(); this.#apply(); }}>
      <p class="heading" id="custom-heading">${this.#i18n.t.customRange}</p>
      <label class="field"><span>${this.#i18n.t.from_}</span>
        <input id="from" part="input" type=${type} .value=${live(this._from)} min=${minText ?? nothing} max=${maxText ?? nothing}
          aria-invalid=${fromBad ? 'true' : nothing} aria-describedby=${fromBad ? 'error' : nothing}
          @input=${(e: Event) => { this.#stop(e); this._from = (e.target as HTMLInputElement).value; }} @change=${this.#stop} /></label>
      <label class="field"><span>${this.#i18n.t.to}</span>
        <input id="to" part="input" type=${type} .value=${live(this._to)} min=${minText ?? nothing} max=${maxText ?? nothing} ?disabled=${this._lockEnd}
          aria-invalid=${toBad ? 'true' : nothing} aria-describedby=${toBad ? 'error' : nothing}
          @input=${(e: Event) => { this.#stop(e); this._to = (e.target as HTMLInputElement).value; }} @change=${this.#stop} /></label>
      <label class="check"><input id="now" part="now" type="checkbox" .checked=${live(this._lockEnd)}
        @change=${(e: Event) => { this.#stop(e); this._lockEnd = (e.target as HTMLInputElement).checked; }} @input=${this.#stop} /> ${this.#i18n.t.endIsNow}</label>
      ${error ? html`<p class="error" id="error">${error}</p>` : nothing}
      <button class="apply" part="apply" type="submit">${this.#i18n.t.apply}</button>
    </form>`;
  }

  protected override render() {
    const presets = this.presets;
    const label = valueLabel(this.value, presets, this.#i18n.lang, this.#i18n.t);
    const range = this.range;
    const buttons = this.variant === 'buttons';
    const custom = !!range && !isPreset(this.value);
    const showPresets = !this._customOnly;
    const showCustom = !this.noCustom;
    const clock = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.5V8l2.25 1.5"/></svg>`;
    const trigger = buttons
      ? html`<div class="segments" part="segments" role="group" aria-labelledby=${this.label ? 'label' : nothing} aria-label=${this.label ? nothing : this.#i18n.t.timeRange}>
          ${presets.map((p) => html`<button class="segment preset" part="preset" type="button" aria-pressed=${String(p.value === this.value)}
            title=${p.value === this.value ? this.#resolved(range) : nothing} ?disabled=${this.disabled} @click=${() => this.#choose(p.value)}>${p.label}</button>`)}
          ${this.noCustom ? nothing : html`<button class="segment trigger" part="trigger" type="button" aria-haspopup="dialog" aria-expanded=${String(this._open)}
            aria-pressed=${String(custom)} aria-label=${custom ? format(this.#i18n.t.customRangeValue, { range: label }) : this.#i18n.t.customRange} title=${custom ? this.#resolved(range) : nothing}
            ?disabled=${this.disabled} @click=${() => (this._open ? this.hide() : this.show(true))}>${clock}${custom ? html`<span class="text">${label}</span>` : nothing}</button>`}
        </div>`
      : html`<button class="trigger" part="trigger" type="button" aria-haspopup="dialog" aria-expanded=${String(this._open)}
          aria-labelledby=${this.label ? 'label value' : 'value'} ?disabled=${this.disabled} title=${this.#resolved(range) || nothing}
          @pointerenter=${() => this.requestUpdate()} @focus=${() => this.requestUpdate()}
          @click=${() => (this._open ? this.hide() : this.show())}>
          ${clock}
          <span class="text" id="value">${label || this.#i18n.t.chooseTimeRange}</span>
          <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>
        </button>`;
    return html`
      ${this.label ? html`<span class="label" part="label" id="label">${this.label}</span>` : nothing}
      ${trigger}
      <div class="panel" part="panel" popover="auto" role="dialog" aria-label=${this.label || this.#i18n.t.timeRange} @toggle=${this.#onToggle}>
        <div class="body">
          ${showPresets ? html`<div class="presets" part="presets" role="group" aria-labelledby="presets-heading" @keydown=${this.#onPresetKey}>
            <p class="heading" id="presets-heading">${this.#i18n.t.relative}</p>
            ${presets.map((p) => html`<button class="preset" part="preset" type="button"
              aria-pressed=${String(p.value === this.value)} @click=${() => this.#choose(p.value)}>${p.label}</button>`)}
            ${this.noRelativeInput ? nothing : this.#relative()}
          </div>` : nothing}
          ${showCustom ? this.#customForm() : nothing}
        </div>
        ${range ? html`<p class="summary" part="summary">${isPreset(this.value) ? `${label}: ` : ''}${this.#resolved(range)}</p>` : nothing}
      </div>`;
  }
}

if (!customElements.get('pf-time-range-picker')) customElements.define('pf-time-range-picker', PfTimeRangePicker);

declare global {
  interface HTMLElementTagNameMap {
    'pf-time-range-picker': PfTimeRangePicker;
  }
}
