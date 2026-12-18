import { css, html, nothing, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { PfComponent } from './component';
import {
  FILTER_OPERATORS,
  MAX_FILTER_DEPTH,
  allComplete,
  conditionsOf,
  emptyFilters,
  filterId,
  isGroup,
  normalizeFilters,
  removeFilter,
  replaceFilter,
  type FilterCondition,
  type FilterField,
  type FilterGroup,
  type FilterLogic,
  type FilterNode,
  type FilterOperator,
} from './filter-tree';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { filterForm } from './messages/filter-form';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...filterForm };

/** The fields written in the page: an `<optgroup>` per field picked from options, an `<option>` per typed field. */
export function readFilterFields(host: Element): FilterField[] {
  const fields: FilterField[] = [];
  const keyOf = (el: Element, label: string) => el.getAttribute('data-key') || el.getAttribute('value') || label;
  for (const child of host.children) {
    if (child.localName === 'option') {
      const label = (child.getAttribute('label') ?? child.textContent ?? '').trim();
      fields.push({ key: keyOf(child, label), label });
    } else if (child.localName === 'optgroup') {
      const label = child.getAttribute('label') ?? '';
      const options = [...child.querySelectorAll(':scope > option')].map((option) => {
        const text = (option.getAttribute('label') ?? option.textContent ?? '').trim();
        return { value: option.getAttribute('value') ?? text, label: text };
      });
      fields.push({ key: keyOf(child, label), label, options });
    }
  }
  return fields;
}

/**
 * @category Data Tables
 * @description A filter form, self-contained: conditions (a field, an operator, a value) joined by
 * "all" or "any", in groups nested up to `max-depth` levels. The fields are the page's content:
 * an `<optgroup label="Status" data-key="status">` of `<option>`s is a field whose value is picked
 * from them, and an `<option value="name">Name</option>` is a field whose value is typed. Or set
 * `fields` from script. Apply fires `pf-submit` with the filters, tidied (empty groups gone, a group
 * of one replaced by its condition); it stays disabled while a condition is unfinished. Give the
 * result to `pf-table`'s `filters`, or to a server.
 * @slot - `<option>` and `<optgroup>` elements (not rendered).
 * @prop value - The filters (a `FilterGroup`): set it to start from the active filters.
 * @prop fields - The fields (`{ key, label, options? }[]`); from the markup unless set.
 * @prop label - Names the form (default "Filters").
 * @prop maxDepth - How deep groups may nest (`max-depth`, default 3: the top group and two inside).
 * @prop submitLabel, cancelLabel, clearLabel - Button text (`submit-label` "Apply", `cancel-label` "Cancel", `clear-label` "Clear all").
 * @prop noCancel - No Cancel button (`no-cancel`).
 * @event pf-submit - `{ filters }`: Apply was pressed. Bubbles.
 * @event pf-cancel - Cancel was pressed. Bubbles.
 * @event pf-change - `{ filters }`: the form changed (unfinished conditions included). Bubbles.
 * @csspart form, group, logic, condition, field, operator, value, remove, add, footer, button, submit
 */
export class PfFilterForm extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    label: { type: String },
    maxDepth: { type: Number, attribute: 'max-depth' },
    submitLabel: { type: String, attribute: 'submit-label' },
    cancelLabel: { type: String, attribute: 'cancel-label' },
    clearLabel: { type: String, attribute: 'clear-label' },
    noCancel: { type: Boolean, attribute: 'no-cancel' },
    _announcement: { state: true },
    _touched: { state: true },
  };
  declare label: string | undefined;
  declare maxDepth: number;
  declare submitLabel: string | undefined;
  declare cancelLabel: string | undefined;
  declare clearLabel: string | undefined;
  declare noCancel: boolean;
  declare _announcement: string;
  /** Set once focus has left a control: unfinished conditions are marked from then on. */
  declare _touched: boolean;

  static override styles = css`
    :host {
      --_line: color-mix(in srgb, var(--text-color, currentColor) 16%, transparent);
      color: var(--text-color, inherit);
      display: block;
      font-size: 0.875rem;
    }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    form { display: flex; flex-direction: column; gap: 0.75rem; }
    fieldset { border: 0; display: flex; flex-direction: column; gap: 0.5rem; margin: 0; min-width: 0; padding: 0; }
    fieldset fieldset {
      background: color-mix(in srgb, var(--text-color, currentColor) 3%, transparent);
      border: 1px solid var(--_line);
      border-radius: 0.5rem;
      padding: 0.625rem;
    }
    legend { font-weight: 600; padding: 0; }
    fieldset fieldset { position: relative; }
    .head { inset-block-start: 0.375rem; inset-inline-end: 0.375rem; position: absolute; }
    .logic { align-items: center; display: inline-flex; gap: 0.375rem; }
    .row {
      align-items: center;
      display: grid;
      gap: 0.5rem;
      grid-template-columns: minmax(8rem, 1fr) minmax(6rem, 0.6fr) minmax(8rem, 1fr) auto;
    }
    .join { color: var(--subtext-color, inherit); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; }
    select, input {
      background: var(--pf-field-bg, color-mix(in srgb, var(--text-color, currentColor) 6%, var(--body-background-color, transparent)));
      border: 1px solid color-mix(in srgb, var(--text-color, currentColor) 20%, transparent);
      border-radius: 0.375rem;
      color: inherit;
      font: inherit;
      min-width: 0;
      padding: 0.375rem 0.5rem;
    }
    .logic select { padding-block: 0.125rem; }
    [aria-invalid='true'] { border-color: var(--pf-filter-error, #c62828); }
    button {
      align-items: center;
      background: none;
      border: 1px solid var(--_line);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      display: inline-flex;
      font: inherit;
      gap: 0.25rem;
      justify-content: center;
      min-height: 2rem;
      padding: 0.25rem 0.625rem;
    }
    button:hover:not(:disabled) { background: color-mix(in srgb, var(--text-color, currentColor) 8%, transparent); }
    button:disabled { cursor: not-allowed; opacity: 0.45; }
    .remove { border-color: transparent; padding: 0; width: 2rem; }
    .remove svg, .add svg { height: 1rem; width: 1rem; }
    .adds { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .add { border-style: dashed; }
    .empty { color: var(--subtext-color, inherit); margin: 0; }
    .footer { align-items: center; border-top: 1px solid var(--_line); display: flex; flex-wrap: wrap; gap: 0.5rem; padding-top: 0.75rem; }
    .footer .clear { margin-inline-end: auto; }
    .submit { background: var(--accent-pri, CanvasText); border-color: transparent; color: var(--pf-filter-submit-text, Canvas); }
    .submit:hover:not(:disabled) { background: color-mix(in srgb, var(--accent-pri, CanvasText) 85%, black); }
    :is(select, input, button):focus-visible { outline: 2px solid var(--accent-pri, currentColor); outline-offset: 1px; }
    @media (max-width: 36rem) {
      .row { grid-template-columns: 1fr 1fr auto; }
      .row .value { grid-column: 1 / 3; grid-row: 2; }
    }
  `;

  #observer: MutationObserver | null = null;
  #fields: FilterField[] = [];
  #fieldsFromScript = false;
  #value: FilterGroup = emptyFilters();
  /** The id of the node to focus after the next render. */
  #focusNext: string | null = null;

  constructor() {
    super();
    this.maxDepth = MAX_FILTER_DEPTH;
    this.noCancel = false;
    this._announcement = '';
    this._touched = false;
  }

  /** The fields people can filter by. Setting them stops the element reading the markup. */
  get fields(): FilterField[] {
    return this.#fields;
  }
  set fields(fields: FilterField[]) {
    this.#fieldsFromScript = true;
    const old = this.#fields;
    this.#fields = fields;
    this.requestUpdate('fields', old);
  }

  /** The filters, as they stand in the form. */
  get value(): FilterGroup {
    return this.#value;
  }
  set value(value: FilterGroup | null | undefined) {
    const old = this.#value;
    this.#value = value ? structuredClone(value) : emptyFilters();
    this.requestUpdate('value', old);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#read();
    this.#observer = new MutationObserver(() => this.#read());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #read(): void {
    if (this.#fieldsFromScript) return;
    const old = this.#fields;
    this.#fields = readFilterFields(this);
    this.requestUpdate('fields', old);
  }

  #set(value: FilterGroup, said?: string): void {
    this.#value = value;
    if (said) this._announcement = said;
    this.requestUpdate();
    this.dispatchEvent(new CustomEvent('pf-change', { detail: { filters: structuredClone(value) }, bubbles: true }));
  }

  #newCondition(): FilterCondition {
    return { id: filterId('c'), field: '', operator: 'is', value: '' };
  }

  #addCondition(group: FilterGroup): void {
    const condition = this.#newCondition();
    this.#focusNext = condition.id;
    this.#set(replaceFilter(this.#value, group.id, (g) => ({ ...(g as FilterGroup), children: [...(g as FilterGroup).children, condition] })), this.#i18n.t.conditionAdded);
  }

  #addGroup(group: FilterGroup): void {
    const condition = this.#newCondition();
    const inner: FilterGroup = { id: filterId('g'), logic: group.logic === 'and' ? 'or' : 'and', children: [condition] };
    this.#focusNext = condition.id;
    this.#set(replaceFilter(this.#value, group.id, (g) => ({ ...(g as FilterGroup), children: [...(g as FilterGroup).children, inner] })), this.#i18n.t.groupAdded);
  }

  #remove(node: FilterNode, parent: FilterGroup): void {
    // Focus goes to the next node in the group, or the previous one, or the group's Add button.
    const index = parent.children.findIndex((child) => child.id === node.id);
    const neighbour = parent.children[index + 1] ?? parent.children[index - 1];
    this.#focusNext = neighbour ? neighbour.id : `add-${parent.id}`;
    this.#set(removeFilter(this.#value, node.id), isGroup(node) ? this.#i18n.t.groupRemoved : this.#i18n.t.conditionRemoved);
  }

  #update(id: string, patch: Partial<FilterCondition> | Partial<FilterGroup>): void {
    this.#set(replaceFilter(this.#value, id, (node) => ({ ...node, ...patch }) as FilterNode));
  }

  #clear(): void {
    this.#focusNext = `add-${this.#value.id}`;
    this.#set({ ...this.#value, children: [] }, this.#i18n.t.allConditionsRemoved);
  }

  #submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (!allComplete(this.#value)) return;
    const filters = normalizeFilters(this.#value);
    this.#value = filters;
    this.requestUpdate();
    const count = conditionsOf(filters).length;
    this._announcement = `${count} ${count === 1 ? 'condition' : 'conditions'} applied`;
    this.dispatchEvent(new CustomEvent('pf-submit', { detail: { filters: structuredClone(filters) }, bubbles: true }));
  };

  protected override updated(): void {
    if (!this.#focusNext) return;
    const id = this.#focusNext;
    this.#focusNext = null;
    const target = this.renderRoot.querySelector<HTMLElement>(`[data-focus="${id}"]`);
    target?.focus();
  }

  #icon(d: string): TemplateResult {
    return html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d=${d}/></svg>`;
  }

  #condition(condition: FilterCondition, parent: FilterGroup, index: number, showErrors: boolean): TemplateResult {
    const field = this.#fields.find((f) => f.key === condition.field);
    const n = index + 1;
    const stop = (e: Event) => e.stopPropagation();
    const missingField = showErrors && !condition.field;
    const missingValue = showErrors && !!condition.field && !condition.value.trim();
    return html`
      ${index > 0 ? html`<span class="join" aria-hidden="true">${parent.logic === 'and' ? this.#i18n.t.and_ : this.#i18n.t.or_}</span>` : nothing}
      <div class="row" part="condition" role="group" aria-label=${format(this.#i18n.t.condition, { n })}>
        <select part="field" aria-label=${format(this.#i18n.t.conditionField, { n })} data-focus=${condition.id} aria-invalid=${missingField ? 'true' : 'false'}
          @change=${(e: Event) => { stop(e); this.#update(condition.id, { field: (e.target as HTMLSelectElement).value, value: '' }); }}>
          <option value="" ?selected=${!condition.field} disabled>${this.#i18n.t.field}</option>
          ${this.#fields.map((f) => html`<option value=${f.key} ?selected=${f.key === condition.field}>${f.label}</option>`)}
        </select>
        <select part="operator" aria-label=${format(this.#i18n.t.conditionOperator, { n })}
          @change=${(e: Event) => { stop(e); this.#update(condition.id, { operator: (e.target as HTMLSelectElement).value as FilterOperator }); }}>
          ${FILTER_OPERATORS.filter((op) => op !== 'contains' || !field?.options).map(
            (op) => html`<option value=${op} ?selected=${op === condition.operator}>${{ is: this.#i18n.t.opIs, 'is-not': this.#i18n.t.opIsNot, contains: this.#i18n.t.opContains }[op]}</option>`,
          )}
        </select>
        ${field?.options
          ? html`<select class="value" part="value" aria-label=${format(this.#i18n.t.conditionValue, { n })} aria-invalid=${missingValue ? 'true' : 'false'}
              @change=${(e: Event) => { stop(e); this.#update(condition.id, { value: (e.target as HTMLSelectElement).value }); }}>
              <option value="" ?selected=${!condition.value} disabled>${this.#i18n.t.value}</option>
              ${field.options.map((o) => html`<option value=${o.value} ?selected=${o.value === condition.value}>${o.label}</option>`)}
            </select>`
          : html`<input class="value" part="value" aria-label=${format(this.#i18n.t.conditionValue, { n })} placeholder=${this.#i18n.t.value} ?disabled=${!condition.field}
              aria-invalid=${missingValue ? 'true' : 'false'} .value=${live(condition.value)}
              @input=${(e: Event) => { stop(e); this.#update(condition.id, { value: (e.target as HTMLInputElement).value }); }}
              @change=${stop} />`}
        <button type="button" class="remove" part="remove" aria-label=${format(this.#i18n.t.removeCondition, { n })} @click=${() => this.#remove(condition, parent)}>
          ${this.#icon('M4 4l8 8M12 4l-8 8')}</button>
      </div>`;
  }

  #group(group: FilterGroup, depth: number, parent: FilterGroup | null, index: number, showErrors: boolean): TemplateResult {
    const top = !parent;
    const name = top ? (this.label ?? this.#i18n.t.filters) : format(this.#i18n.t.group, { n: index + 1 });
    const plus = this.#icon('M8 3v10M3 8h10');
    let conditionIndex = 0;
    const body = html`
      ${group.children.length > 1
        ? html`<label class="logic" part="logic">${this.#i18n.t.matchBefore}
            <select @change=${(e: Event) => { e.stopPropagation(); this.#update(group.id, { logic: (e.target as HTMLSelectElement).value as FilterLogic }); }}>
              <option value="and" ?selected=${group.logic === 'and'}>${this.#i18n.t.matchAll}</option>
              <option value="or" ?selected=${group.logic === 'or'}>${this.#i18n.t.matchAny}</option>
            </select> ${this.#i18n.t.matchAfter}</label>`
        : nothing}
      ${top && !group.children.length ? html`<p class="empty">${this.#i18n.t.noConditions}</p>` : nothing}
      ${repeat(group.children, (child) => child.id, (child, i) => {
        if (isGroup(child)) {
          return html`${i > 0 ? html`<span class="join" aria-hidden="true">${group.logic === 'and' ? this.#i18n.t.and_ : this.#i18n.t.or_}</span>` : nothing}
            ${this.#group(child, depth + 1, group, i, showErrors)}`;
        }
        return this.#condition(child, group, conditionIndex++, showErrors);
      })}
      <div class="adds">
        <button type="button" class="add" part="add" data-focus=${`add-${group.id}`} @click=${() => this.#addCondition(group)}>${plus}${this.#i18n.t.addCondition}</button>
        ${depth < this.maxDepth
          ? html`<button type="button" class="add" part="add" @click=${() => this.#addGroup(group)}>${plus}${this.#i18n.t.addGroup}</button>`
          : nothing}
      </div>`;
    if (top) return html`<fieldset part="group"><legend class="sr">${name}</legend>${body}</fieldset>`;
    return html`<fieldset part="group" data-focus=${group.id} tabindex="-1">
      <legend>${name}</legend>
      <div class="head">
        <button type="button" class="remove" part="remove" aria-label=${format(this.#i18n.t.removeGroup, { n: index + 1 })} @click=${() => this.#remove(group, parent)}>
          ${this.#icon('M4 4l8 8M12 4l-8 8')}</button></div>
      ${body}</fieldset>`;
  }

  protected override render() {
    const complete = allComplete(this.#value);
    const showErrors = this._touched;
    return html`
      <form part="form" aria-label=${(this.label ?? this.#i18n.t.filters)} novalidate @submit=${this.#submit}
        @focusout=${() => { this._touched = true; }}>
        ${this.#group(this.#value, 1, null, 0, showErrors)}
        <div class="footer" part="footer">
          <button type="button" class="clear" part="button" ?disabled=${!this.#value.children.length} @click=${() => this.#clear()}>${(this.clearLabel ?? this.#i18n.t.clearAll)}</button>
          ${this.noCancel
            ? nothing
            : html`<button type="button" part="button" @click=${() => this.dispatchEvent(new CustomEvent('pf-cancel', { bubbles: true }))}>${(this.cancelLabel ?? this.#i18n.t.cancel)}</button>`}
          <button type="submit" class="submit" part="button submit" ?disabled=${!complete}
            aria-describedby=${complete ? nothing : 'unfinished'}>${(this.submitLabel ?? this.#i18n.t.apply)}</button>
          <span id="unfinished" class="sr">${complete ? '' : this.#i18n.t.unfinishedConditions}</span>
        </div>
      </form>
      <span class="sr" role="status">${this._announcement}</span>`;
  }
}

if (!customElements.get('pf-filter-form')) customElements.define('pf-filter-form', PfFilterForm);

declare global {
  interface HTMLElementTagNameMap {
    'pf-filter-form': PfFilterForm;
  }
}
