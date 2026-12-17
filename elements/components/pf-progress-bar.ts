import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

export type PfProgressType = 'info' | 'success' | 'warning' | 'error';
export type PfProgressStatus = 'good' | 'warning' | 'bad' | 'unreachable';
export type PfProgressStepState = 'complete' | 'current' | 'pending';

/** A number clamped to [min, max]; 0 (or min) when it isn't one. */
export const clamp = (value: unknown, min: number, max: number): number => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

/** The state of each step (1-based) when `current` is the step in progress. */
export function stepStates(steps: number, current: number): PfProgressStepState[] {
  const count = Math.floor(Number(steps));
  if (!Number.isFinite(count) || count < 2) return [];
  const at = Math.floor(clamp(current, 0, count));
  return Array.from({ length: count }, (_, i) => (i + 1 < at ? 'complete' : i + 1 === at ? 'current' : 'pending'));
}

/**
 * @category Data Visualization
 * @description A progress bar: how far along some work is (`value`, 0–100), work of unknown length
 * (`indeterminate`, a band sliding along the track), or work in named stages (`steps` with
 * `current-step`: earlier steps filled in the success colour, the current one in the bar's colour).
 * Colour by `type`, or by `status` from the alert palette, to match other health indicators. A
 * `role="progressbar"` named by `label` or by the `label-before` slot.
 * @prop value - Percent done, clamped to 0–100.
 * @prop indeterminate - The amount is unknown.
 * @prop type - `info` (default), `success`, `warning` or `error`.
 * @prop status - `good`, `warning`, `bad` or `unreachable` (`--chart-alert-1`…`4`); wins over `type`.
 * @prop size - `sm` (default, 0.5rem) or `lg` (1rem).
 * @prop label - The accessible name. Without it, the `label-before` slot names the bar.
 * @prop steps - Splits the bar into this many equal steps (2 or more); `currentStep` (`current-step`) is the one in progress, from 1; 0 leaves them all empty.
 * @slot label-before - Text before the bar (names it when there's no `label`).
 * @slot label-after - Text after the bar (a percentage, a count).
 * @csspart track, fill, step
 * @cssprop --pf-progress-color - The fill, over `type` and `status`.
 */
export class PfProgressBar extends PfComponent {
  static override properties = {
    value: { type: Number },
    indeterminate: { type: Boolean, reflect: true },
    type: { type: String, reflect: true },
    status: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
    steps: { type: Number },
    currentStep: { type: Number, attribute: 'current-step' },
  };
  declare value: number;
  declare indeterminate: boolean;
  declare type: PfProgressType;
  declare status: PfProgressStatus | undefined;
  declare size: 'sm' | 'lg';
  declare label: string | undefined;
  declare steps: number | undefined;
  declare currentStep: number;

  static override styles = css`
    :host {
      --_info: var(--token-feedback-info-accent, var(--accent-pri, #2563eb));
      --_success: var(--token-state-success-muted, var(--chart-alert-1, #15803d));
      --_warning: var(--token-feedback-warning-accent, #d97706);
      --_error: var(--token-feedback-error-accent, #dc2626);
      --_fill: var(--_info);
      --_track: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent);
      --_h: 0.5rem;
      align-items: center;
      color: var(--token-text-foreground, var(--text-color, inherit));
      display: flex;
      font-size: 0.875rem;
      gap: 0.5rem;
    }
    :host([hidden]) { display: none; }
    :host([size='lg']) { --_h: 1rem; }
    :host([type='success']) { --_fill: var(--_success); }
    :host([type='warning']) { --_fill: var(--_warning); }
    :host([type='error']) { --_fill: var(--_error); }
    :host([status='good']) { --_fill: var(--chart-alert-1, #84cc16); }
    :host([status='warning']) { --_fill: var(--chart-alert-2, #f59e0b); }
    :host([status='bad']) { --_fill: var(--chart-alert-3, #ef4444); }
    :host([status='unreachable']) { --_fill: var(--chart-alert-4, #9e9e9e); }
    .bar { align-items: center; display: flex; flex: 1; gap: 0.5rem; min-width: 0; }
    .track { background: var(--_track); border-radius: 999px; flex: 1; height: var(--_h); overflow: hidden; position: relative; }
    .fill {
      background: var(--pf-progress-color, var(--_fill));
      border-radius: inherit;
      height: 100%;
      transition: width var(--duration-base, 0.5s) var(--ease-out-cubic, ease-out), background-color 0.5s;
    }
    :host([indeterminate]) .fill { animation: slide 1.2s ease-in-out infinite; left: -30%; position: absolute; top: 0; width: 30%; }
    @keyframes slide { to { left: 100%; } }
    .steps { display: flex; flex: 1; gap: 2px; height: var(--_h); }
    .step { background: var(--_track); border-radius: 999px; flex: 1; transition: background-color 0.5s; }
    .step[data-state='complete'] { background: var(--_success); }
    .step[data-state='current'] { background: var(--pf-progress-color, var(--_fill)); }
    slot[name]::slotted(*) { flex: none; }
    @media (prefers-reduced-motion: reduce) {
      :host([indeterminate]) .fill { animation-duration: 3.6s; }
      .fill, .step { transition: none; }
    }
    @media (forced-colors: active) {
      .track, .step { border: 1px solid CanvasText; }
      .fill, .step[data-state='complete'], .step[data-state='current'] { background: Highlight; }
    }
  `;

  constructor() {
    super();
    this.value = 0;
    this.indeterminate = false;
    this.type = 'info';
    this.size = 'sm';
    this.currentStep = 0;
  }

  protected override render() {
    const states = this.indeterminate ? [] : stepStates(this.steps ?? 0, this.currentStep);
    const stepped = states.length > 0;
    const value = clamp(this.value, 0, 100);
    const now = stepped ? Math.floor(clamp(this.currentStep, 0, states.length)) : value;
    const track = stepped
      ? html`<div class="steps" part="track" data-name="progress-bar-track">${states.map(
          (state) => html`<div class="step" part="step" data-name="progress-bar-step" data-state=${state}></div>`,
        )}</div>`
      : html`<div class="track" part="track" data-name="progress-bar-track"
          ><div class="fill" part="fill" style=${this.indeterminate ? '' : `width:${value}%`}></div></div>`;
    return html`<div class="bar" role="progressbar" data-name="progress-bar" aria-label=${this.label || nothing}
      aria-labelledby=${this.label ? nothing : 'before'} aria-valuemin="0" aria-valuemax=${stepped ? states.length : 100}
      aria-valuenow=${this.indeterminate ? nothing : now} aria-busy=${this.indeterminate ? 'true' : nothing}
      ><span id="before"><slot name="label-before"></slot></span>${track}<slot name="label-after"></slot></div>`;
  }
}

if (!customElements.get('pf-progress-bar')) customElements.define('pf-progress-bar', PfProgressBar);

declare global {
  interface HTMLElementTagNameMap {
    'pf-progress-bar': PfProgressBar;
  }
}
