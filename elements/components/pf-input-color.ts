import { css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfInputBase } from './input-base';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { inputColor } from './messages/input-color';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...inputColor };

/** `#rgb` or `#rrggbb` (any case). */
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#rgb` → `#rrggbb`, lower case; anything that isn't a hex colour → null. */
export function normalizeHex(value: string): string | null {
  const v = value.trim();
  if (!HEX.test(v)) return null;
  const hex = v.length === 4 ? `#${[...v.slice(1)].map((c) => c + c).join('')}` : v;
  return hex.toLowerCase();
}

/** The WCAG relative luminance of `#rrggbb`. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio of two hex colours (1 to 21), or null when either isn't one. */
export function contrastRatio(a: string, b: string): number | null {
  const [x, y] = [normalizeHex(a), normalizeHex(b)];
  if (!x || !y) return null;
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * @category Form Controls
 * @description A colour field: label, hint, info tooltip and error in shadow DOM around the browser's
 * own colour picker (the swatch) and the hex code as text, kept in step. With `contrast-against`, a
 * badge beside the field shows the WCAG contrast ratio with that colour (AA, AA for large text only,
 * or below AA); it advises and never blocks. Form-associated: it submits the hex under `name`.
 * @prop value - The colour as `#rrggbb`. Setting it doesn't fire `pf-change`.
 * @prop label - The label above the field; `hide-label` keeps it for screen readers only.
 * @prop name, required, readonly, disabled - As on a form field.
 * @prop invalid, hintText, errorText, infoText - As on `pf-input`.
 * @prop contrastAgainst - A hex colour to measure contrast with (`contrast-against`).
 * @prop contrastLabel - What the pair is, for the badge's description, e.g. "text on background" (`contrast-label`).
 * @prop pickerLabel - Names the swatch for screen readers (`picker-label`, default "Pick a colour").
 * @slot label - Extra label content, before the label text.
 * @slot input-actions - Buttons or icons at the end of the field.
 * @event pf-change - The colour changed by the user: `{ value }` (`#rrggbb`). Typing fires it once the text is a hex colour. Bubbles, composed.
 * @csspart head, label, info, hint, field, swatch, input, contrast, error
 * @cssprop --pf-field-bg - The field's fill.
 */
export class PfInputColor extends PfInputBase {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    ...PfInputBase.properties,
    contrastAgainst: { type: String, attribute: 'contrast-against' },
    contrastLabel: { type: String, attribute: 'contrast-label' },
    pickerLabel: { type: String, attribute: 'picker-label' },
    _text: { state: true },
  };
  declare contrastAgainst: string | undefined;
  declare contrastLabel: string | undefined;
  declare pickerLabel: string | undefined;
  /** The text being typed, while it isn't (yet) a hex colour. */
  declare _text: string | null;

  static override styles = [
    PfInputBase.baseStyles,
    css`
      .swatch {
        background: none;
        block-size: 1.5rem;
        border: 0;
        cursor: pointer;
        flex: none;
        inline-size: 1.75rem;
        margin-inline-start: 0.375rem;
        padding: 0;
      }
      .swatch::-webkit-color-swatch-wrapper { padding: 0; }
      .swatch::-webkit-color-swatch { border: 1px solid color-mix(in srgb, currentColor 25%, transparent); border-radius: 0.25rem; }
      .swatch::-moz-color-swatch { border: 1px solid color-mix(in srgb, currentColor 25%, transparent); border-radius: 0.25rem; }
      .swatch:disabled { cursor: not-allowed; }
      .swatch:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
      .control { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: lowercase; }
      .contrast { border-radius: 0.25rem; font-size: 0.6875rem; font-weight: 600; padding: 0.125rem 0.25rem; white-space: nowrap; }
      .contrast[data-level='aa'] { background: color-mix(in srgb, #16a34a 20%, transparent); color: var(--token-text-success, light-dark(#15803d, #4ade80)); }
      .contrast[data-level='large'] { background: color-mix(in srgb, #ca8a04 20%, transparent); color: var(--token-text-warning, light-dark(#a16207, #facc15)); }
      .contrast[data-level='fail'] { background: color-mix(in srgb, #dc2626 20%, transparent); color: var(--token-text-error, light-dark(#b91c1c, #f87171)); }
    `,
  ];

  constructor() {
    super();
    this._text = null;
  }

  #set(hex: string): void {
    if (hex === this.value) return;
    this.value = hex;
    this.emitChange({ value: hex });
  }

  #onPick = (event: Event): void => {
    event.stopPropagation();
    this._text = null;
    this.#set((event.target as HTMLInputElement).value.toLowerCase());
  };

  #onType = (event: Event): void => {
    event.stopPropagation();
    const text = (event.target as HTMLInputElement).value;
    const raw = text.startsWith('#') ? text : `#${text}`;
    const hex = normalizeHex(raw);
    // A full code shows as the value; anything shorter stays as typed until it's left.
    this._text = hex && raw.length === 7 ? null : text;
    if (hex) this.#set(hex);
  };

  /** Leaving the text shows the value: a short code as the full one, a partial one as the colour before it. */
  #onBlur = (): void => {
    this._text = null;
  };

  #contrast() {
    if (!this.contrastAgainst) return nothing;
    const ratio = contrastRatio(this.value, this.contrastAgainst);
    if (ratio === null) return nothing;
    const shown = ratio.toFixed(1);
    const [level, text, says] =
      ratio >= 4.5
        ? ['aa', `AA ${shown}:1`, this.#i18n.t.contrastAA]
        : ratio >= 3
          ? ['large', `AA-lg ${shown}:1`, this.#i18n.t.contrastLarge]
          : ['fail', `⚠ ${shown}:1`, this.#i18n.t.contrastFail];
    const pair = this.contrastLabel ? format(this.#i18n.t.contrastFor, { name: this.contrastLabel }) : '';
    return html`<span class="contrast" part="contrast" data-level=${level} title=${format(this.#i18n.t.contrastTitle, { ratio: shown, pair, says })}
      ><span aria-hidden="true">${text}</span><span class="sr">${format(this.#i18n.t.contrastSr, { ratio: shown, pair, says })}</span></span>`;
  }

  protected renderControl() {
    const hex = normalizeHex(this.value) ?? '#000000';
    const locked = this.readonly || this.disabled;
    return this.renderField(
      html`<input id="control" class="control" part="input" data-name="input" type="text" spellcheck="false" autocomplete="off"
        .value=${live(this._text ?? this.value)} name=${this.name ?? nothing} placeholder=${this.placeholder ?? '#rrggbb'}
        pattern="#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})" maxlength="7"
        ?required=${this.required} ?readonly=${this.readonly} ?disabled=${this.disabled}
        aria-invalid=${this.isInvalid ? 'true' : nothing} aria-describedby=${this.describedBy || nothing}
        @input=${this.#onType} @change=${(e: Event) => e.stopPropagation()} @blur=${this.#onBlur} />`,
      html`<input class="swatch" part="swatch" type="color" .value=${live(hex)} aria-label=${(this.pickerLabel ?? this.#i18n.t.pickColour)} ?disabled=${locked}
        @input=${this.#onPick} @change=${(e: Event) => e.stopPropagation()} />`,
      this.#contrast(),
    );
  }
}

if (!customElements.get('pf-input-color')) customElements.define('pf-input-color', PfInputColor);

declare global {
  interface HTMLElementTagNameMap {
    'pf-input-color': PfInputColor;
  }
}
