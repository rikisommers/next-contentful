import { css, html, nothing, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { PfComponent } from './component';
import { TOKEN_GROUPS, TOKENS, referenceOf, type Token, type TokenGroup, type TokenType } from './tokens';
import {
  CONTRAST_PAIRS,
  contrastRatio,
  defaultValue,
  emptyOverrides,
  overrideCount,
  overridesCss,
  overridesJson,
  parseComputedColor,
  parseOverrides,
  toHex,
  type TokenOverrides,
  type TokenScheme,
} from './token-overrides';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { tokenEditor } from './messages/token-editor';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...tokenEditor };

type Density = 'lg' | 'md' | 'sm';
const STYLE_ID = 'pf-token-overrides';
const WEIGHTS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'];

/**
 * @category Tools
 * @description A token editor, self-contained: every design token (`tokens.ts`) grouped by tier and
 * group, with a control by type (a colour picker and the value for colours, a weight select, a text
 * field for sizes, shadows and the rest). Values only: tokens are changed, not added or renamed. A
 * value can be a literal or a reference to another token of the same type (`var(--…)`, suggested).
 * Changes apply live as overrides in a stylesheet after `tokens.css` (`:root` for light,
 * `[data-theme='dark']` for dark), so every element on the page follows. Light/dark and the input
 * density are set on the `target` element. Overrides persist in localStorage, and export as CSS or
 * DTCG JSON (copied or downloaded); JSON imports back. A contrast list checks the main text and
 * background pairs against WCAG AA (4.5:1).
 * @prop target - A selector for the element themed by the dark and density switches (default `html`).
 * @prop storageKey - Where overrides persist (`storage-key`, default "pf-token-overrides"; empty: not kept).
 * @prop label - Names the editor (default "Design tokens").
 * @prop overrides - The changed values, `{ light, dark }`.
 * @event pf-change - `{ overrides }`: a value changed, was reset or imported. Bubbles.
 * @csspart header, toolbar, contrast, group, row, name, value, swatch, reset, footer
 */
export class PfTokenEditor extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    target: { type: String },
    storageKey: { type: String, attribute: 'storage-key' },
    label: { type: String },
    _scheme: { state: true },
    _density: { state: true },
    _query: { state: true },
    _changedOnly: { state: true },
    _open: { state: true },
    _computed: { state: true },
    _message: { state: true },
  };
  declare target: string;
  declare storageKey: string;
  declare label: string | undefined;
  declare _scheme: TokenScheme;
  declare _density: Density;
  declare _query: string;
  declare _changedOnly: boolean;
  declare _open: Set<string>;
  /** Resolved colours (`rgb()`) of the colour tokens shown, read from the page. */
  declare _computed: Map<string, string>;
  declare _message: string;

  #overrides: TokenOverrides = emptyOverrides();
  #probe: HTMLElement | null = null;
  #frame = 0;

  static override styles = css`
    :host {
      --_line: color-mix(in srgb, currentColor 15%, transparent);
      background: var(--pf-token-editor-bg, var(--token-surface-foreground, Canvas));
      color: var(--pf-token-editor-fg, var(--token-text-foreground, CanvasText));
      display: flex;
      flex-direction: column;
      font: 13px/1.4 system-ui, sans-serif;
      max-height: 100%;
      min-height: 0;
    }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    header { border-bottom: 1px solid var(--_line); display: grid; gap: 0.5rem; padding: 0.75rem; }
    h2 { font-size: 0.9375rem; margin: 0; }
    .row-wrap { align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .seg { border: 1px solid var(--_line); border-radius: 0.375rem; display: inline-flex; overflow: hidden; }
    .seg button { border: 0; border-radius: 0; }
    .seg button[aria-pressed='true'] { background: color-mix(in srgb, currentColor 14%, transparent); font-weight: 600; }
    button, input, select {
      background: transparent;
      border: 1px solid var(--_line);
      border-radius: 0.375rem;
      color: inherit;
      font: inherit;
      min-height: 1.75rem;
      padding: 0.125rem 0.5rem;
    }
    button { cursor: pointer; }
    button:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    button:disabled { cursor: default; opacity: 0.45; }
    input[type='search'] { flex: 1; min-width: 8rem; }
    label.check { align-items: center; display: inline-flex; gap: 0.375rem; }
    :is(button, input, select, summary):focus-visible { outline: 2px solid var(--token-state-active-accent, Highlight); outline-offset: 1px; }
    .body { flex: 1; min-height: 0; overflow: auto; padding: 0.25rem 0.75rem 0.75rem; }
    details { border-bottom: 1px solid var(--_line); }
    summary { align-items: baseline; cursor: pointer; display: flex; gap: 0.5rem; padding: 0.5rem 0; }
    summary .tier { font-size: 0.6875rem; letter-spacing: 0.04em; opacity: 0.65; text-transform: uppercase; }
    summary .count { margin-inline-start: auto; opacity: 0.65; }
    .note { margin: 0 0 0.5rem; opacity: 0.75; }
    .token {
      align-items: center;
      border-radius: 0.25rem;
      display: grid;
      gap: 0.375rem;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.1fr) 1.75rem;
      padding: 0.1875rem 0.25rem;
    }
    .token[data-changed] { background: color-mix(in srgb, var(--token-state-active-accent, Highlight) 10%, transparent); }
    .name { font: 12px/1.3 ui-monospace, monospace; overflow-wrap: anywhere; }
    .token input:not([type='color']), .token select { min-width: 0; width: 100%; }
    .token input { font: 12px ui-monospace, monospace; }
    input[type='color'] { block-size: 1.75rem; inline-size: 2rem; padding: 0.125rem; }
    .swatch { border: 1px solid var(--_line); border-radius: 0.25rem; display: inline-block; height: 1.5rem; width: 2rem; }
    .reset { padding: 0; width: 1.75rem; }
    .reset[hidden] { visibility: hidden; display: inline-block; }
    .contrast { display: grid; gap: 0.125rem; margin: 0.25rem 0 0.5rem; }
    .pair { display: flex; gap: 0.5rem; justify-content: space-between; }
    .pair .ratio { font-variant-numeric: tabular-nums; }
    .pair[data-fail] .ratio { color: var(--token-text-error, #c62828); font-weight: 600; }
    footer { border-top: 1px solid var(--_line); display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.75rem; }
    footer .spacer { flex: 1; }
    .file { align-items: center; border: 1px solid var(--_line); border-radius: 0.375rem; cursor: pointer; display: inline-flex; min-height: 1.75rem; padding: 0.125rem 0.5rem; }
    .file:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    .file:focus-within { outline: 2px solid var(--token-state-active-accent, Highlight); outline-offset: 1px; }
    .empty { opacity: 0.7; padding: 1rem 0; }
  `;

  constructor() {
    super();
    this.target = 'html';
    this.storageKey = 'pf-token-overrides';
    this._scheme = 'light';
    this._density = 'lg';
    this._query = '';
    this._changedOnly = false;
    this._open = new Set(['text', 'surface']);
    this._computed = new Map();
    this._message = '';
  }

  /** The changed values. Setting them applies them. */
  get overrides(): TokenOverrides {
    return structuredClone(this.#overrides);
  }
  set overrides(value: TokenOverrides) {
    this.#overrides = { light: { ...value?.light }, dark: { ...value?.dark } };
    this.#apply(false);
  }

  get #targetEl(): HTMLElement {
    return (document.querySelector<HTMLElement>(this.target) ?? document.documentElement);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    const el = this.#targetEl;
    this._scheme = el.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    this._density = el.classList.contains('density-sm') ? 'sm' : el.classList.contains('density-md') ? 'md' : 'lg';
    if (this.storageKey) {
      try {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) this.#overrides = parseOverrides(saved).overrides;
      } catch {
        /* a bad saved value starts empty */
      }
    }
    this.#apply(false);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this.#frame);
    this.#probe?.remove();
    this.#probe = null;
  }

  /** Writes the overrides stylesheet (last in the head, so it wins over tokens.css), saves, and re-reads colours. */
  #apply(emit = true): void {
    let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
    }
    style.textContent = overridesCss(this.#overrides);
    document.head.append(style);
    if (this.storageKey) {
      try {
        if (overrideCount(this.#overrides)) localStorage.setItem(this.storageKey, overridesJson(this.#overrides));
        else localStorage.removeItem(this.storageKey);
      } catch {
        /* storage may be unavailable */
      }
    }
    this.requestUpdate();
    this.#measureSoon();
    if (emit) this.dispatchEvent(new CustomEvent('pf-change', { detail: { overrides: this.overrides }, bubbles: true }));
  }

  /** Reads the resolved colour of every colour token (on the next frame, after the styles apply). */
  #measureSoon(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      const target = this.#targetEl;
      if (!this.#probe) {
        this.#probe = document.createElement('span');
        this.#probe.hidden = true;
        this.#probe.setAttribute('aria-hidden', 'true');
      }
      if (this.#probe.parentElement !== target) target.append(this.#probe);
      const probe = this.#probe;
      const computed = new Map<string, string>();
      for (const token of TOKENS) {
        if (token.type !== 'color') continue;
        probe.style.color = `var(${token.name})`;
        computed.set(token.name, getComputedStyle(probe).color);
      }
      probe.style.color = '';
      this._computed = computed;
    });
  }

  #value(name: string): string {
    return this.#overrides[this._scheme][name] ?? defaultValue(name, this._scheme);
  }

  #isChanged(name: string): boolean {
    return name in this.#overrides[this._scheme];
  }

  #set(name: string, value: string): void {
    const trimmed = value.trim();
    const scheme = this.#overrides[this._scheme];
    if (!trimmed || trimmed === defaultValue(name, this._scheme)) delete scheme[name];
    else scheme[name] = trimmed;
    this.#apply();
  }

  #reset(name: string): void {
    delete this.#overrides[this._scheme][name];
    this.#apply();
    this._message = `${name} reset`;
  }

  #resetAll(): void {
    this.#overrides = emptyOverrides();
    this.#apply();
    this._message = 'Every token reset';
  }

  #setScheme(scheme: TokenScheme): void {
    const el = this.#targetEl;
    // Paint the new theme in one step (tokens.css turns transitions off while this is set).
    el.setAttribute('data-theme-switching', '');
    if (scheme === 'dark') el.setAttribute('data-theme', 'dark');
    else el.removeAttribute('data-theme');
    requestAnimationFrame(() => requestAnimationFrame(() => el.removeAttribute('data-theme-switching')));
    this._scheme = scheme;
    this.#measureSoon();
  }

  #setDensity(density: Density): void {
    const el = this.#targetEl;
    el.classList.remove('density-sm', 'density-md');
    if (density !== 'lg') el.classList.add(`density-${density}`);
    this._density = density;
  }

  #rgb(name: string): number[] | null {
    const color = this._computed.get(name);
    return color ? (parseComputedColor(color)?.rgb ?? null) : null;
  }

  async #copy(kind: 'css' | 'json'): Promise<void> {
    const text = kind === 'css' ? overridesCss(this.#overrides) : overridesJson(this.#overrides);
    try {
      await navigator.clipboard.writeText(text);
      this._message = `Copied the ${kind.toUpperCase()}`;
    } catch {
      this._message = 'Copying was blocked; use Download';
    }
  }

  #download(kind: 'css' | 'json'): void {
    const text = kind === 'css' ? overridesCss(this.#overrides) : overridesJson(this.#overrides);
    const url = URL.createObjectURL(new Blob([text], { type: kind === 'css' ? 'text/css' : 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `tokens.${kind === 'css' ? 'css' : 'tokens.json'}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  /** Imports DTCG JSON (or `{ light, dark }`), replacing the current overrides. */
  importJson(text: string): void {
    try {
      const { overrides, unknown } = parseOverrides(text);
      this.#overrides = overrides;
      this.#apply();
      const n = overrideCount(overrides);
      this._message = `Imported ${n} ${n === 1 ? 'value' : 'values'}${unknown.length ? `; skipped ${unknown.length} unknown` : ''}`;
    } catch {
      this._message = 'That file is not token JSON';
    }
  }

  #onImport = async (event: Event): Promise<void> => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.importJson(await file.text());
    input.value = '';
  };

  /** The groups and their tokens that match the search and the "changed" filter. */
  #visible(): [TokenGroup, Token[]][] {
    const q = this._query.trim().toLowerCase();
    return TOKEN_GROUPS.map((group): [TokenGroup, Token[]] => [
      group,
      TOKENS.filter(
        (t) =>
          t.group === group.id &&
          (!q || t.name.includes(q) || this.#value(t.name).toLowerCase().includes(q)) &&
          (!this._changedOnly || this.#isChanged(t.name)),
      ),
    ]).filter(([, tokens]) => tokens.length > 0);
  }

  #toggleGroup(id: string, open: boolean): void {
    const next = new Set(this._open);
    if (open) next.add(id);
    else next.delete(id);
    this._open = next;
  }

  #control(token: Token): TemplateResult {
    const value = this.#value(token.name);
    const list = `list-${token.type}`;
    const text = html`<input part="value" aria-label=${`${token.name} value`} list=${list} .value=${live(value)}
      @change=${(e: Event) => this.#set(token.name, (e.target as HTMLInputElement).value)}
      @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') this.#set(token.name, (e.target as HTMLInputElement).value); }} />`;
    if (token.type === 'color') {
      const rgb = this.#rgb(token.name);
      return html`<input type="color" part="swatch" aria-label=${`${token.name} colour`} .value=${live(rgb ? toHex(rgb) : '#000000')}
          @input=${(e: Event) => this.#set(token.name, (e.target as HTMLInputElement).value)} />${text}`;
    }
    if (token.type === 'fontWeight' && !referenceOf(value)) {
      return html`<span></span><select part="value" aria-label=${`${token.name} value`}
        @change=${(e: Event) => this.#set(token.name, (e.target as HTMLSelectElement).value)}>
        ${WEIGHTS.map((w) => html`<option value=${w} ?selected=${w === value}>${w}</option>`)}</select>`;
    }
    return html`<span></span>${text}`;
  }

  #row(token: Token): TemplateResult {
    const changed = this.#isChanged(token.name);
    const ref = referenceOf(this.#value(token.name));
    return html`<div class="token" part="row" ?data-changed=${changed} title=${ref ? `Refers to ${ref}` : ''}>
      <code class="name" part="name">${token.name}</code>
      ${this.#control(token)}
      <button type="button" class="reset" part="reset" ?hidden=${!changed} aria-label=${`Reset ${token.name}`}
        @click=${() => this.#reset(token.name)}>↺</button>
    </div>`;
  }

  #contrast(): TemplateResult {
    const rows = CONTRAST_PAIRS.map(([label, fg, bg]) => {
      const a = this.#rgb(fg);
      const b = this.#rgb(bg);
      const ratio = a && b ? contrastRatio(a, b) : null;
      return { label, fg, bg, ratio };
    });
    const failing = rows.filter((r) => r.ratio !== null && r.ratio < 4.5).length;
    return html`<details part="contrast" ?open=${this._open.has('contrast')}
        @toggle=${(e: Event) => this.#toggleGroup('contrast', (e.target as HTMLDetailsElement).open)}>
      <summary>Contrast <span class="tier">AA 4.5:1</span><span class="count">${failing ? `${failing} below AA` : 'all pass'}</span></summary>
      <div class="contrast">
        ${rows.map((r) => html`<div class="pair" ?data-fail=${r.ratio !== null && r.ratio < 4.5} title=${`${r.fg} on ${r.bg}`}>
          <span>${r.label}</span><span class="ratio">${r.ratio === null ? '–' : `${r.ratio.toFixed(2)}:1`}</span></div>`)}
      </div>
    </details>`;
  }

  protected override render() {
    const visible = this.#visible();
    const searching = !!this._query.trim() || this._changedOnly;
    const count = overrideCount(this.#overrides);
    const types: TokenType[] = ['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'shadow', 'transition', 'other'];
    return html`
      <header part="header">
        <h2>${(this.label ?? this.#i18n.t.designTokens)}</h2>
        <div class="row-wrap" part="toolbar">
          <span class="seg" role="group" aria-label="Scheme">
            ${(['light', 'dark'] as const).map((s) => html`<button type="button" aria-pressed=${String(this._scheme === s)} @click=${() => this.#setScheme(s)}>${s === 'light' ? 'Light' : 'Dark'}</button>`)}
          </span>
          <span class="seg" role="group" aria-label="Density">
            ${(['lg', 'md', 'sm'] as const).map((d) => html`<button type="button" aria-pressed=${String(this._density === d)} @click=${() => this.#setDensity(d)}>${d.toUpperCase()}</button>`)}
          </span>
        </div>
        <div class="row-wrap">
          <input type="search" aria-label="Search tokens" placeholder="Search tokens or values" .value=${live(this._query)}
            @input=${(e: Event) => { this._query = (e.target as HTMLInputElement).value; }} />
          <label class="check"><input type="checkbox" .checked=${this._changedOnly}
            @change=${(e: Event) => { this._changedOnly = (e.target as HTMLInputElement).checked; }} />Changed only</label>
        </div>
      </header>
      <div class="body">
        ${this.#contrast()}
        ${visible.length
          ? visible.map(([group, tokens]) => html`<details part="group" ?open=${searching || this._open.has(group.id)}
              @toggle=${(e: Event) => { if (!searching) this.#toggleGroup(group.id, (e.target as HTMLDetailsElement).open); }}>
              <summary>${group.label} <span class="tier">${group.tier}</span><span class="count">${tokens.length}</span></summary>
              ${searching || this._open.has(group.id)
                ? html`${group.note ? html`<p class="note">${group.note}</p>` : nothing}${tokens.map((t) => this.#row(t))}`
                : nothing}
            </details>`)
          : html`<p class="empty">No token matches.</p>`}
      </div>
      <footer part="footer">
        <span>${count} changed${this._scheme === 'dark' ? ' (editing dark)' : ''}</span>
        <span class="spacer"></span>
        <button type="button" ?disabled=${!count} @click=${() => this.#resetAll()}>Reset all</button>
        <button type="button" @click=${() => this.#copy('css')}>Copy CSS</button>
        <button type="button" @click=${() => this.#copy('json')}>Copy JSON</button>
        <button type="button" @click=${() => this.#download('json')}>Download JSON</button>
        <label class="file">Import JSON<input type="file" class="sr" accept="application/json,.json" @change=${this.#onImport} /></label>
      </footer>
      ${types.map((type) => html`<datalist id=${`list-${type}`}>${TOKENS.filter((t) => t.type === type).map((t) => html`<option value=${`var(${t.name})`}></option>`)}</datalist>`)}
      <span class="sr" role="status">${this._message}</span>
    `;
  }
}

if (!customElements.get('pf-token-editor')) customElements.define('pf-token-editor', PfTokenEditor);

declare global {
  interface HTMLElementTagNameMap {
    'pf-token-editor': PfTokenEditor;
  }
}

