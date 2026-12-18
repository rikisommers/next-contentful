import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { cssEasing, duration, easing } from './motion';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { stepper } from './messages/stepper';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...stepper };

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepState = 'complete' | 'success' | 'skipped' | 'current' | 'invalid' | 'upcoming';

/** A step given as data (`items`), for a stepper without `<pf-step>` children (and without content). */
export interface StepItem {
  value?: string;
  label: string;
  description?: string;
  optional?: boolean;
  complete?: boolean;
  invalid?: boolean;
  success?: boolean;
  skipped?: boolean;
  disabled?: boolean;
}

/** Done: complete, succeeded or skipped. */
const done = (step: PfStep): boolean => step.complete || step.success || step.skipped;

/**
 * @category Navigation
 * @description One step of a `<pf-stepper>`: its content, shown while it's the current step. Its
 * `label` names the step in the stepper's list; `value` identifies it (default: its position).
 * @slot - The step's content.
 * @prop value - The step's id.
 * @prop label - The step's name. `description` - a line under it.
 * @prop optional - Can be skipped in a `linear` stepper.
 * @prop complete - Done. Reflected; set by the stepper's Next, or by the page.
 * @prop invalid - Has errors (shown on the step, and said to screen readers). Set by the page.
 * @prop success - Done, and it went well (a distinct mark; counts as complete). Set by the page.
 * @prop skipped - Passed over (a distinct mark; counts as done for `linear` and Finish). Set by the page.
 * @prop disabled - Can't be reached.
 * @prop active - The current step; set by `<pf-stepper>`. Reflected. Put it on the initial step so
 *   the page shows the right one before the script loads.
 */
export class PfStep extends PfComponent {
  static override properties = {
    value: { type: String, reflect: true },
    label: { type: String },
    description: { type: String },
    optional: { type: Boolean, reflect: true },
    complete: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    success: { type: Boolean, reflect: true },
    skipped: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
  };
  declare value: string | undefined;
  declare label: string | undefined;
  declare description: string | undefined;
  declare optional: boolean;
  declare complete: boolean;
  declare invalid: boolean;
  declare success: boolean;
  declare skipped: boolean;
  declare disabled: boolean;
  declare active: boolean;

  static override styles = css`
    :host { display: block; }
    :host(:not([active])) { display: none; }
  `;

  constructor() {
    super();
    this.optional = false;
    this.complete = false;
    this.invalid = false;
    this.success = false;
    this.skipped = false;
    this.disabled = false;
    this.active = false;
  }

  protected override updated(changed: PropertyValues<this>): void {
    // Tell the stepper its list changed.
    for (const key of ['label', 'value', 'description', 'optional', 'complete', 'invalid', 'success', 'skipped', 'disabled'] as const) {
      if (changed.has(key)) {
        this.dispatchEvent(new Event('pf-step-update', { bubbles: true }));
        return;
      }
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

/**
 * @category Navigation
 * @description A stepper with state: the steps of a process, which one is current and which are
 * done, from its `<pf-step>` children. Renders the list of steps (numbers, ticks, errors, the line
 * between) and the current step's content, and with `controls` the Back, Next and Finish buttons.
 * `linear` only lets the person reach a step once the required steps before it are complete.
 * Moving is announced, and focus moves to the new step's content.
 * @slot - `<pf-step>`s.
 * @slot actions - Extra buttons beside Back and Next (with `controls`).
 * @prop label - Names the stepper (the list of steps).
 * @prop value - The current step's `value`. Defaults to the step marked `active`, else the first
 *   step not complete.
 * @prop linear - Steps open in order: a step is reachable when every required step before it is complete.
 * @prop orientation - `horizontal` (default: steps across, content below) or `vertical` (steps down the side).
 * @prop controls - Render Back, Next and Finish buttons; `back-label`, `next-label`, `finish-label` name them.
 * @prop next-disabled - Next and Finish can't be pressed (the current step isn't valid yet).
 * @prop items - The steps as data (`StepItem[]`) instead of `<pf-step>` children: the list only, no content.
 * @event pf-change - The person is moving to another step: `{ value, previous, via }` (`via`: `next`,
 *   `back` or `step`, a step in the list). Cancelable (to
 * @prop readonly - Shows where a process is at, with nothing to press: the steps aren't buttons and
 *   there is no content panel (steps marked `complete` and the current `value` set by the page).
 *   keep them on a step that isn't valid yet); bubbles.
 * @event pf-finish - Finish was pressed on the last step and every required step is complete:
 *   `{ values }` (the complete steps). Bubbles.
 * @csspart steps, step, marker, label, description, panel, controls, button
 */
export class PfStepper extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    label: { type: String },
    value: { type: String, reflect: true },
    linear: { type: Boolean, reflect: true },
    orientation: { type: String, reflect: true },
    controls: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    backLabel: { type: String, attribute: 'back-label' },
    nextLabel: { type: String, attribute: 'next-label' },
    finishLabel: { type: String, attribute: 'finish-label' },
    nextDisabled: { type: Boolean, attribute: 'next-disabled', reflect: true },
    items: { attribute: false },
    _steps: { state: true },
    _announcement: { state: true },
  };
  declare label: string | undefined;
  declare value: string | undefined;
  declare linear: boolean;
  declare orientation: StepperOrientation;
  declare controls: boolean;
  declare readonly: boolean;
  declare backLabel: string | undefined;
  declare nextLabel: string | undefined;
  declare finishLabel: string | undefined;
  declare nextDisabled: boolean;
  declare items: StepItem[] | undefined;
  declare _steps: PfStep[];
  declare _announcement: string;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; font-size: 0.875rem; }
    .frame { display: flex; flex-direction: column; gap: 1.25rem; }
    :host([orientation='vertical']) .frame { flex-direction: row; }
    @container (max-width: 36rem) { :host([orientation='vertical']) .frame { flex-direction: column; } }
    .wrap { container-type: inline-size; }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    ol { display: flex; gap: 0.5rem; list-style: none; margin: 0; padding: 0; }
    :host([orientation='vertical']) ol { flex: none; flex-direction: column; gap: 0; width: min(16rem, 40%); }
    li { align-items: center; display: flex; flex: 1; gap: 0.5rem; min-width: 0; }
    :host([orientation='vertical']) li { align-items: stretch; flex: none; flex-direction: column; gap: 0; }
    /* The line to the next step. */
    li:not(:last-child)::after {
      background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 15%, transparent);
      content: '';
      flex: 1;
      height: 2px;
      min-width: 1rem;
    }
    :host([orientation='vertical']) li:not(:last-child)::after { align-self: flex-start; flex: none; height: 1.25rem; margin: 0.25rem 0 0.25rem calc(0.875rem - 1px); min-width: 0; width: 2px; }
    li:is([data-state='complete'], [data-state='success'], [data-state='skipped']):not(:last-child)::after { background: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    .step {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 0.5rem;
      color: var(--token-text-muted, var(--subtext-color, inherit));
      cursor: pointer;
      display: flex;
      font: inherit;
      gap: 0.5rem;
      margin: -0.25rem;
      min-width: 0;
      padding: 0.25rem;
      text-align: start;
    }
    .step:disabled { cursor: default; }
    button.step:not(:disabled):hover .name { text-decoration: underline; }
    .step:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    li:is([data-state='current'], [data-state='complete'], [data-state='success'], [data-state='invalid']) .step { color: var(--token-text-foreground, var(--text-color, inherit)); }
    li[data-disabled] .step { opacity: 0.5; }
    .marker {
      align-items: center;
      background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent);
      border-radius: 50%;
      display: inline-flex;
      flex: none;
      font-size: 0.75rem;
      font-weight: 600;
      height: 1.75rem;
      justify-content: center;
      transition: background-color var(--duration-fast, 0.2s), color var(--duration-fast, 0.2s);
      width: 1.75rem;
    }
    .marker svg { height: 0.875rem; width: 0.875rem; }
    li[data-state='current'] .marker { background: var(--token-state-active-accent, var(--accent-pri, currentColor)); color: var(--token-color-brand-primary-foreground, var(--text-on-accent, #fff)); }
    li[data-state='complete'] .marker { background: color-mix(in srgb, var(--token-state-active-accent, var(--accent-pri, currentColor)) 20%, transparent); color: var(--token-state-active-accent, var(--accent-pri, currentColor)); }
    li[data-state='success'] .marker { background: var(--pf-stepper-success, #16a34a); color: #fff; }
    li[data-state='skipped'] .marker { background: color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent); color: var(--subtext-color, inherit); }
    [hidden] { display: none !important; }
    li[data-state='invalid'] .marker { background: var(--pf-stepper-error, #dc2626); color: #fff; }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .name { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    li[data-state='current'] .name { font-weight: 600; }
    .description { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; }
    /* Across, the descriptions only fit when there's room. */
    @container (max-width: 40rem) { :host(:not([orientation='vertical'])) .description { display: none; } }
    @container (max-width: 30rem) { :host(:not([orientation='vertical'])) li:not([data-state='current']) .text { display: none; } }
    .body { display: flex; flex: 1 1 auto; flex-direction: column; gap: 1rem; min-width: 0; }
    .panel:focus { outline: none; }
    .panel:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 4px; }
    .controls { align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .controls .spacer { flex: 1; }
    .controls button {
      background: none;
      border: 1px solid color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 25%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      font: inherit;
      font-weight: 500;
      padding: 0.5rem 1rem;
    }
    .controls button.primary { background: var(--token-state-active-accent, var(--accent-pri, currentColor)); border-color: var(--token-state-active-accent, var(--accent-pri, currentColor)); color: var(--token-color-brand-primary-foreground, var(--text-on-accent, #fff)); }
    .controls button:disabled { cursor: not-allowed; opacity: 0.4; }
    .controls button:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .marker { transition: none; } }
  `;

  constructor() {
    super();
    this.linear = false;
    this.orientation = 'horizontal';
    this.controls = false;
    this.readonly = false;
    this.nextDisabled = false;
    this._steps = [];
    this._announcement = '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pf-step-update', this.#sync);
    this.#sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pf-step-update', this.#sync);
  }

  /** Steps made from `items`: detached `<pf-step>`s, so they behave like children. */
  #itemSteps: PfStep[] | undefined;

  #sync = (): void => {
    this._steps = this.#itemSteps ?? [...this.children].filter((el): el is PfStep => el instanceof PfStep);
    this.#applyActive();
    this.requestUpdate();
  };

  /** The steps, in order. */
  get steps(): PfStep[] {
    return this._steps;
  }

  #valueOf(step: PfStep): string {
    return step.value ?? String(this._steps.indexOf(step));
  }

  /** The current step: `value`, else the one marked active, else the first not complete, else the last. */
  get current(): PfStep | undefined {
    const steps = this._steps;
    return (
      steps.find((s) => this.value !== undefined && this.#valueOf(s) === this.value) ??
      steps.find((s) => s.active) ??
      steps.find((s) => !done(s) && !s.disabled) ??
      steps[steps.length - 1]
    );
  }

  /** The complete (or succeeded) steps' values, in order. */
  get completed(): string[] {
    return this._steps.filter((s) => s.complete || s.success).map((s) => this.#valueOf(s));
  }

  #applyActive(): void {
    const current = this.current;
    for (const step of this._steps) step.active = step === current;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('items')) {
      this.#itemSteps = this.items?.map((item) => Object.assign(document.createElement('pf-step'), item));
      this.#sync();
    }
    if (changed.has('value')) this.#applyActive();
  }

  /** Every required step is done (complete, succeeded or skipped). */
  get isComplete(): boolean {
    return this._steps.every((s) => done(s) || s.optional || s.disabled);
  }

  /** Whether a step can be reached: not disabled, and (`linear`) every required step before it complete. */
  reachable(step: PfStep): boolean {
    if (step.disabled) return false;
    if (!this.linear) return true;
    const index = this._steps.indexOf(step);
    return this._steps.slice(0, index).every((s) => done(s) || s.optional || s.disabled);
  }

  #state(step: PfStep): StepState {
    if (step.invalid) return 'invalid';
    if (step === this.current) return 'current';
    if (step.success) return 'success';
    if (step.skipped) return 'skipped';
    return step.complete ? 'complete' : 'upcoming';
  }

  /** Goes to a step (by value or element), if it can be reached and no `pf-change` listener cancels. */
  goTo(target: string | PfStep, focus = true, via: 'next' | 'back' | 'step' = 'step'): boolean {
    const step = typeof target === 'string' ? this._steps.find((s) => this.#valueOf(s) === target) : target;
    const from = this.current;
    if (!step || step === from || !this.reachable(step)) return false;
    const value = this.#valueOf(step);
    const event = new CustomEvent('pf-change', {
      detail: { value, previous: from ? this.#valueOf(from) : undefined, via },
      bubbles: true,
      cancelable: true,
    });
    if (!this.dispatchEvent(event)) return false;
    this.value = value;
    const index = this._steps.indexOf(step);
    this._announcement = `${format(this.#i18n.t.stepOf, { n: index + 1, count: this._steps.length, label: step.label ?? value })}${step.complete ? `${this.#i18n.t.listSeparator}${this.#i18n.t.complete}` : ''}`;
    void this.updateComplete.then(() => {
      if (focus) this.renderRoot.querySelector<HTMLElement>('.panel')?.focus({ preventScroll: false });
      this.#enter();
    });
    return true;
  }

  /** Marks the current step complete and goes to the next reachable one. */
  next(): boolean {
    const current = this.current;
    if (!current) return false;
    const index = this._steps.indexOf(current);
    const ahead = this._steps.slice(index + 1).find((s) => !s.disabled);
    if (!ahead) return false;
    const was = current.complete;
    current.complete = true;
    if (this.goTo(ahead, true, 'next')) return true;
    current.complete = was;
    this.requestUpdate();
    return false;
  }

  /** Goes back to the previous step that can be reached. */
  previous(): boolean {
    const current = this.current;
    if (!current) return false;
    const index = this._steps.indexOf(current);
    const back = this._steps.slice(0, index).reverse().find((s) => this.reachable(s));
    return back ? this.goTo(back, true, 'back') : false;
  }

  /** Marks the last step complete and fires `pf-finish`, when every required step is complete. */
  finish(): boolean {
    const current = this.current;
    if (current) current.complete = true;
    this.requestUpdate();
    const missing = this._steps.find((s) => !done(s) && !s.optional && !s.disabled);
    if (missing) {
      this._announcement = `${missing.label ?? this.#valueOf(missing)} isn't complete`;
      if (current !== missing) this.goTo(missing, true, 'next');
      return false;
    }
    this._announcement = this.#i18n.t.allStepsComplete;
    this.dispatchEvent(new CustomEvent('pf-finish', { detail: { values: this.completed }, bubbles: true }));
    return true;
  }

  /** Clears every step's `complete` and `invalid`, and goes back to the first step. */
  reset(): void {
    for (const step of this._steps) {
      step.complete = false;
      step.invalid = false;
      step.success = false;
      step.skipped = false;
    }
    this.requestUpdate();
    const first = this._steps.find((s) => !s.disabled);
    this.value = first ? this.#valueOf(first) : undefined;
    this._announcement = '';
  }

  /** The new step's entrance (the motion tokens' base duration), unless motion is reduced. */
  #enter(): void {
    const panel = this.renderRoot?.querySelector<HTMLElement>('.panel');
    if (!panel?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    panel.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
      duration: duration.base * 1000,
      easing: cssEasing(easing.outCubic),
    });
  }

  #marker(step: PfStep, index: number) {
    const state = this.#state(step);
    if (state === 'invalid') return html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M8 4v5M8 12v.01"/></svg>`;
    if (state === 'skipped') return html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M4.5 8h7"/></svg>`;
    if (state === 'complete' || state === 'success') return html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>`;
    return String(index + 1);
  }

  protected override render() {
    const steps = this._steps;
    const current = this.current;
    const index = current ? steps.indexOf(current) : -1;
    const last = index === steps.length - 1;
    const canBack = steps.slice(0, Math.max(0, index)).some((s) => this.reachable(s));
    return html`<div class="wrap"><div class="frame">
      <ol part="steps" aria-label=${this.label ?? nothing}>
        ${steps.map((step, i) => {
          const state = this.#state(step);
          const words = [
            state === 'complete' || (step.complete && state === 'current') ? this.#i18n.t.complete : '',
            step.success ? this.#i18n.t.succeeded : '',
            step.skipped ? this.#i18n.t.skipped : '',
            step.invalid ? this.#i18n.t.hasErrors : '',
            step.optional ? this.#i18n.t.optionalWord : '',
          ].filter(Boolean).join(this.#i18n.t.listSeparator);
          const content = html`<span class="marker" part="marker" aria-hidden="true">${this.#marker(step, i)}</span>
            <span class="text">
              <span class="name" part="label">${step.label ?? this.#valueOf(step)}${words ? html`<span class="sr"> (${words})</span>` : nothing}</span>
              ${step.description
                ? html`<span class="description" part="description">${step.description}</span>`
                : step.optional
                  ? html`<span class="description" part="description" aria-hidden="true">${this.#i18n.t.optional}</span>`
                  : nothing}
            </span>`;
          return html`<li part="step" data-state=${state} ?data-disabled=${step.disabled}>
            ${this.readonly
              ? html`<span class="step" id=${`step-${i}`} aria-current=${step === current ? 'step' : nothing}>${content}</span>`
              : html`<button class="step" type="button" id=${`step-${i}`} aria-current=${step === current ? 'step' : nothing}
                  ?disabled=${!this.reachable(step)} @click=${() => this.goTo(step)}>${content}</button>`}
          </li>`;
        })}
      </ol>
      ${this.readonly ? html`<slot hidden @slotchange=${this.#sync}></slot>` : html`<div class="body">
        <div class="panel" part="panel" role=${this.#itemSteps ? nothing : 'group'} tabindex="-1" ?hidden=${!!this.#itemSteps}
          aria-label=${current ? format(this.#i18n.t.stepOf, { n: index + 1, count: steps.length, label: current.label ?? this.#valueOf(current) }) : nothing}>
          <slot @slotchange=${this.#sync}></slot>
        </div>
        ${this.controls
          ? html`<div class="controls" part="controls">
              <button type="button" part="button" ?disabled=${!canBack} @click=${() => this.previous()}>${(this.backLabel ?? this.#i18n.t.back)}</button>
              <span class="spacer"></span>
              <slot name="actions"></slot>
              ${last
                ? html`<button class="primary" type="button" part="button" ?disabled=${this.nextDisabled} @click=${() => this.finish()}>${(this.finishLabel ?? this.#i18n.t.finish)}</button>`
                : html`<button class="primary" type="button" part="button" ?disabled=${this.nextDisabled} @click=${() => this.next()}>${(this.nextLabel ?? this.#i18n.t.next)}</button>`}
            </div>`
          : nothing}
      </div>`}
    </div>
    <span class="sr" role="status">${this._announcement}</span></div>`;
  }
}

if (!customElements.get('pf-step')) customElements.define('pf-step', PfStep);
if (!customElements.get('pf-stepper')) customElements.define('pf-stepper', PfStepper);

declare global {
  interface HTMLElementTagNameMap {
    'pf-stepper': PfStepper;
    'pf-step': PfStep;
  }
}
