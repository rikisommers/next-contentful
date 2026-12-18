import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { joystick } from './messages/joystick';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...joystick };

export interface JoystickPosition {
  x: number;
  y: number;
}

/** A position clamped to 0–100 and rounded. */
export const clampPosition = ({ x, y }: JoystickPosition): JoystickPosition => ({
  x: Math.round(Math.min(100, Math.max(0, x))),
  y: Math.round(Math.min(100, Math.max(0, y))),
});

/**
 * @category Form Controls
 * @description A 2D position pad (x and y from 0 to 100), self-contained: renders its label, the pad
 * with crosshairs and a knob, and the value in shadow DOM. Drag with a mouse, finger or pen, or
 * focus the pad and use the arrow keys (Shift for steps of 10, Home to centre). Fires `pf-change`
 * with `{ x, y }`. Form-associated (`name`; the value is "x,y").
 * @slot label - A label with markup, instead of `label`.
 * @prop label - Names the pad (always: with `hide-label` it is read but not shown).
 * @prop hide-label - The label is for screen readers only.
 * @prop x - Horizontal position, 0–100 (default 50).
 * @prop y - Vertical position, 0–100 (default 50).
 * @prop disabled - Can't be moved.
 * @prop name - Its form field name.
 * @prop hide-value - No "X: 50% Y: 50%" readout.
 * @event pf-change - The user moved it; `detail` is the new `{ x, y }`. Bubbles. Setting `x` or `y` doesn't fire it.
 * @csspart label, pad, knob, value
 */
export class PfJoystick extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;
  static override shadowRootOptions = { ...PfComponent.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label', reflect: true },
    x: { type: Number },
    y: { type: Number },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    hideValue: { type: Boolean, attribute: 'hide-value', reflect: true },
  };
  declare label: string | undefined;
  declare hideLabel: boolean;
  declare x: number;
  declare y: number;
  declare disabled: boolean;
  declare name: string | undefined;
  declare hideValue: boolean;

  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: column;
      gap: 0.5rem;
      color: var(--token-text-foreground, var(--text-color, inherit));
      font-size: 0.75rem;
      line-height: 1rem;
    }
    :host([disabled]) { opacity: 0.5; }
    :host([hide-label]) .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .pad {
      position: relative;
      width: var(--pf-joystick-size, 8rem);
      height: var(--pf-joystick-size, 8rem);
      overflow: hidden;
      border: 1px solid var(--token-border-muted, var(--surface3, #ccc));
      border-radius: 0.5rem;
      background:
        linear-gradient(var(--token-border-muted, var(--surface3, #ccc)), var(--token-border-muted, var(--surface3, #ccc))) center / 1px 100% no-repeat,
        linear-gradient(var(--token-border-muted, var(--surface3, #ccc)), var(--token-border-muted, var(--surface3, #ccc))) center / 100% 1px no-repeat,
        var(--token-surface-1, var(--surface1, Canvas));
      cursor: crosshair;
      touch-action: none;
    }
    :host([disabled]) .pad { cursor: not-allowed; }
    .pad:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    .knob {
      position: absolute;
      top: var(--y);
      left: var(--x);
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 50%;
      background: var(--token-state-active-accent, var(--accent-pri, currentColor));
      box-shadow: inset 0 0 0 3px var(--token-state-active-accent, var(--accent-pri, currentColor)), inset 0 0 0 6px #fff;
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    .value { color: var(--token-text-active, var(--text-accent, inherit)); font-family: ui-monospace, monospace; }
    .help { display: none; }
  `;

  #internals: ElementInternals | undefined;

  constructor() {
    super();
    this.hideLabel = false;
    this.x = 50;
    this.y = 50;
    this.disabled = false;
    this.hideValue = false;
    this.#internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('x') || changed.has('y')) {
      const { x, y } = clampPosition({ x: Number(this.x) || 0, y: Number(this.y) || 0 });
      if (x !== this.x) this.x = x;
      if (y !== this.y) this.y = y;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('x') || changed.has('y') || changed.has('name')) this.#internals?.setFormValue?.(`${this.x},${this.y}`);
  }

  formResetCallback(): void {
    this.x = Number(this.getAttribute('x') ?? 50);
    this.y = Number(this.getAttribute('y') ?? 50);
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  get #pad(): HTMLElement | null | undefined {
    return this.renderRoot?.querySelector<HTMLElement>('.pad');
  }

  #fromPointer(event: PointerEvent): JoystickPosition | null {
    const r = this.#pad?.getBoundingClientRect();
    if (!r?.width || !r.height) return null;
    return { x: ((event.clientX - r.left) / r.width) * 100, y: ((event.clientY - r.top) / r.height) * 100 };
  }

  #onDown = (event: PointerEvent): void => {
    if (this.disabled || event.button !== 0) return;
    const pad = this.#pad!;
    event.preventDefault();
    pad.setPointerCapture?.(event.pointerId);
    pad.focus();
    const p = this.#fromPointer(event);
    if (p) this.#set(p);
  };

  #onMove = (event: PointerEvent): void => {
    if (!this.#pad?.hasPointerCapture?.(event.pointerId)) return;
    const p = this.#fromPointer(event);
    if (p) this.#set(p);
  };

  #onUp = (event: PointerEvent): void => {
    this.#pad?.releasePointerCapture?.(event.pointerId);
  };

  #onKey = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, JoystickPosition> = {
      ArrowLeft: { x: this.x - step, y: this.y },
      ArrowRight: { x: this.x + step, y: this.y },
      ArrowUp: { x: this.x, y: this.y - step },
      ArrowDown: { x: this.x, y: this.y + step },
      Home: { x: 50, y: 50 },
    };
    const next = moves[event.key];
    if (!next) return;
    event.preventDefault();
    this.#set(next);
  };

  /** Moves the knob and reports the new position. */
  #set(position: JoystickPosition): void {
    const { x, y } = clampPosition(position);
    if (x === this.x && y === this.y) return;
    this.x = x;
    this.y = y;
    this.dispatchEvent(new CustomEvent<JoystickPosition>('pf-change', { detail: { x, y }, bubbles: true }));
  }

  protected override render() {
    const { x, y } = this;
    return html`
      <span class="label" part="label" id="label"><slot name="label">${this.label}</slot></span>
      <div class="pad" part="pad" role="slider" tabindex=${this.disabled ? -1 : 0}
        aria-labelledby="label" aria-describedby="help" aria-disabled=${this.disabled ? 'true' : nothing}
        aria-valuemin="0" aria-valuemax="100" aria-valuenow=${x} aria-valuetext="X ${x}%, Y ${y}%"
        style="--x: ${x}%; --y: ${y}%"
        @pointerdown=${this.#onDown} @pointermove=${this.#onMove} @pointerup=${this.#onUp}
        @pointercancel=${this.#onUp} @keydown=${this.#onKey}>
        <span class="knob" part="knob"></span>
      </div>
      <span class="help" id="help">${this.#i18n.t.joystickHelp}</span>
      ${this.hideValue ? nothing : html`<span class="value" part="value" aria-hidden="true">X: ${x}% Y: ${y}%</span>`}
    `;
  }
}

if (!customElements.get('pf-joystick')) customElements.define('pf-joystick', PfJoystick);

declare global {
  interface HTMLElementTagNameMap {
    'pf-joystick': PfJoystick;
  }
}
