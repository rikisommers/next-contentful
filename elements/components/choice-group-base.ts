/**
 * The base `pf-checkbox-group` and `pf-radio-group` share: the label (required marker, `label` slot,
 * info tooltip), hint and error; the options from `options` or the page's own tags; the layout; and
 * form association.
 * @module elements/components/choice-group-base
 */
import { css, html, nothing, type TemplateResult } from 'lit';
import { PfComponent } from './component';
import { choiceGroupStyles, type ChoiceLayout } from './choice';
import { fieldHeadStyles, renderInfo } from './field-head';

import { LocaleController } from './i18n';
import { common } from './messages/common';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common };

/** An option given as data. */
export interface PfChoiceOption {
  value: string;
  label?: string;
  hintText?: string;
  disabled?: boolean;
  /** Checkbox groups only: start checked. */
  checked?: boolean;
  /** Radio groups only. */
  readonly?: boolean;
}

export abstract class PfChoiceGroupBase extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static formAssociated = true;

  static override properties = {
    label: { type: String },
    hideLabel: { type: Boolean, attribute: 'hide-label' },
    infoText: { type: String, attribute: 'info-text' },
    infoLabel: { type: String, attribute: 'info-label' },
    hintText: { type: String, attribute: 'hint-text' },
    errorText: { type: String, attribute: 'error-text' },
    invalid: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    layout: { type: String, reflect: true },
    name: { type: String, reflect: true },
    options: { attribute: false },
  };
  declare label: string;
  declare hideLabel: boolean;
  declare infoText: string | undefined;
  declare infoLabel: string | undefined;
  declare hintText: string | undefined;
  declare errorText: string | undefined;
  declare invalid: boolean;
  declare required: boolean;
  declare disabled: boolean;
  declare layout: ChoiceLayout;
  declare name: string | undefined;
  /** Options as data; when unset, the group uses its own child tags. */
  declare options: PfChoiceOption[] | undefined;

  static baseStyles = [
    fieldHeadStyles,
    choiceGroupStyles,
    css`
      .group { border: 0; margin: 0; min-width: 0; padding: 0; }
      .head { margin-bottom: 0.5rem; }
      .hint { margin: -0.375rem 0 0.5rem; }
      .error { margin-top: 0.5rem; }
    `,
  ];

  protected internals: ElementInternals | undefined;

  constructor() {
    super();
    this.label = '';
    this.hideLabel = false;
    this.invalid = false;
    this.required = false;
    this.disabled = false;
    this.layout = 'column';
    this.internals = typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
    this.addEventListener('pf-change', this.#onChildChange);
  }

  /** The tag name of the option elements (`pf-checkbox`, `pf-radio`). */
  protected abstract readonly optionTag: string;

  /** Every option element: rendered from `options`, or the page's own. */
  protected get optionElements(): HTMLElement[] {
    const root = this.options ? this.renderRoot : this;
    return [...(root?.querySelectorAll<HTMLElement>(this.optionTag) ?? [])];
  }

  /** Brings the option elements in line with the group's value and state. */
  protected abstract syncOptions(): void;

  /** A child option changed: update the value and fire the group's own event. */
  protected abstract onOptionChange(option: HTMLElement & { value: string }, detail: { checked: boolean }): void;

  #onChildChange = (event: Event): void => {
    // Options rendered from `options` live in the shadow root, so their events reach the group retargeted
    // to it: tell them from the group's own by where the event started.
    const path = event.composedPath();
    if (path[0] === this) return;
    const option = path.find((n) => n instanceof HTMLElement && n.localName === this.optionTag) as (HTMLElement & { value: string }) | undefined;
    if (!option) return;
    event.stopPropagation();
    this.onOptionChange(option, (event as CustomEvent<{ checked: boolean }>).detail);
  };

  protected emitChange(detail: object): void {
    this.dispatchEvent(new CustomEvent('pf-change', { detail, bubbles: true, composed: true }));
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  protected override updated(): void {
    this.syncOptions();
  }

  #onSlotChange = (): void => {
    this.syncOptions();
  };

  protected get describedBy(): string {
    return [this.hintText ? 'hint' : '', this.invalid && this.errorText ? 'error' : ''].filter(Boolean).join(' ');
  }

  protected renderHead(): TemplateResult {
    return html`<div class=${this.hideLabel ? 'head sr' : 'head'} part="head"
        ><span class="label" part="label" id="label"><slot name="label"></slot>${this.label}${this.required
          ? html`<span class="required" aria-hidden="true">*</span>`
          : nothing}</span>${renderInfo(this.infoText, (this.infoLabel ?? this.#i18n.t.moreInfo))}</div
      >${this.hintText ? html`<span class="hint" part="hint" id="hint" data-name="group-hint">${this.hintText}</span>` : nothing}`;
  }

  /** The options: the page's own in the default slot, or ones rendered from `options`. */
  protected renderChoices(renderOption: (option: PfChoiceOption) => TemplateResult): TemplateResult {
    return html`<div class="options" part="options" data-name="group-options"
      ><slot @slotchange=${this.#onSlotChange}></slot>${this.options?.map(renderOption) ?? nothing}</div>`;
  }

  protected renderError(): TemplateResult | typeof nothing {
    return this.invalid && this.errorText
      ? html`<span class="error" part="error" id="error" data-name="group-error">${this.errorText}</span>`
      : nothing;
  }
}
