import { PfEnhancer } from '../base';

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
 * @category Form
 * @description A 2D position pad (x and y from 0 to 100). Drag with a mouse, finger or pen, or
 * focus the pad and use the arrow keys (Shift for steps of 10, Home to centre). Fires `pf-change`
 * with `{ x, y }`. The server renders the pad and knob at the current position; this element adds
 * the interaction.
 * @slot - A `.pf-joystick__pad` (focusable, with `--x` and `--y`) holding a `.pf-joystick__knob`.
 * @prop x - Horizontal position, 0–100.
 * @prop y - Vertical position, 0–100.
 * @event pf-change - `detail` is the new `{ x, y }`.
 */
export class PfJoystick extends PfEnhancer {
  static override properties = { x: { type: Number }, y: { type: Number } };
  declare x: number;
  declare y: number;

  constructor() {
    super();
    this.x = 50;
    this.y = 50;
  }

  get #pad(): HTMLElement | null {
    return this.querySelector('.pf-joystick__pad');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerdown', this.#onDown);
    this.addEventListener('pointermove', this.#onMove);
    this.addEventListener('pointerup', this.#onUp);
    this.addEventListener('pointercancel', this.#onUp);
    this.addEventListener('keydown', this.#onKey);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pointerdown', this.#onDown);
    this.removeEventListener('pointermove', this.#onMove);
    this.removeEventListener('pointerup', this.#onUp);
    this.removeEventListener('pointercancel', this.#onUp);
    this.removeEventListener('keydown', this.#onKey);
  }

  #fromPointer(event: PointerEvent): JoystickPosition | null {
    const pad = this.#pad;
    if (!pad) return null;
    const r = pad.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: ((event.clientX - r.left) / r.width) * 100, y: ((event.clientY - r.top) / r.height) * 100 };
  }

  #onDown = (event: PointerEvent): void => {
    const pad = this.#pad;
    if (!pad || !pad.contains(event.target as Node) || event.button !== 0) return;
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
    if (event.target !== this.#pad) return;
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

  /** Moves the knob now (for smooth dragging) and reports the new position. */
  #set(position: JoystickPosition): void {
    const { x, y } = clampPosition(position);
    if (x === this.x && y === this.y) return;
    this.x = x;
    this.y = y;
    const pad = this.#pad;
    if (pad) {
      pad.style.setProperty('--x', `${x}%`);
      pad.style.setProperty('--y', `${y}%`);
      pad.setAttribute('aria-valuenow', String(x));
      pad.setAttribute('aria-valuetext', `X ${x}%, Y ${y}%`);
    }
    this.dispatchEvent(new CustomEvent<JoystickPosition>('pf-change', { detail: { x, y }, bubbles: true }));
  }
}
if (!customElements.get('pf-joystick')) customElements.define('pf-joystick', PfJoystick);
