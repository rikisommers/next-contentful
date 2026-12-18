import { css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { PfComponent } from './component';
import { renderMarkdown } from './markdown';

import { LocaleController, format } from './i18n';
import { common } from './messages/common';
import { promptMessage } from './messages/prompt-message';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...promptMessage };

export type PromptRole = 'user' | 'assistant';
export type PromptAnimation = 'none' | 'fade' | 'words';
/** A vote: 1 helpful, -1 not helpful, 0 none. */
export type PromptScore = -1 | 0 | 1;

/** One message in a conversation, for `pf-prompt-thread` and `pf-prompt-container`. */
export interface PromptMessage {
  id: string;
  role: PromptRole;
  content: string;
  name?: string;
  timestamp?: string;
  loading?: boolean;
  error?: boolean;
  errorMessage?: string;
  score?: PromptScore;
}

const icon = (d: string, filled = false, flip = false): TemplateResult =>
  html`<svg viewBox="0 0 20 20" aria-hidden="true" class=${flip ? 'flip' : nothing} fill=${filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d=${d} /></svg>`;
const ICONS = {
  copy: 'M7 7V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5v7a1.5 1.5 0 0 1-1.5 1.5H13M4.5 7h7A1.5 1.5 0 0 1 13 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 15.5v-7A1.5 1.5 0 0 1 4.5 7Z',
  check: 'm4 10.5 4 4 8-9',
  edit: 'M13.5 3.5a2.1 2.1 0 0 1 3 3L7 16l-4 1 1-4 9.5-9.5Z',
  up: 'M6 9v8H3.5A.5.5 0 0 1 3 16.5v-7a.5.5 0 0 1 .5-.5H6Zm0 0 3.5-6a1.8 1.8 0 0 1 2.9 2L11.5 8h4.2a1.5 1.5 0 0 1 1.5 1.8l-1.3 6A1.5 1.5 0 0 1 14.4 17H6',
  retry: 'M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3h-3',
};

/** Writes text to the clipboard, falling back to a hidden textarea where the async API isn't allowed. */
export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    try {
      if (!document.execCommand('copy')) throw new Error('copy failed');
    } finally {
      area.remove();
    }
  }
}

/**
 * @category Prompt
 * @description One message in a conversation with an assistant. A user's message is plain text
 * in a bubble; an assistant's is Markdown (rendered safely: no HTML from the text), revealed word
 * by word as it streams in. It can show a typing indicator while waiting, an error with a retry
 * button, and actions: copy and vote on an assistant's message, edit on a user's.
 * @slot - The message's own content, in the server HTML or a rich answer, instead of (or before)
 * `content`. An assistant's message with no `content` has no copy button.
 * @prop sender - `user` (default) or `assistant`. Reflected.
 * @prop content - The text; Markdown for an assistant. Set it again with more text to stream.
 * @prop name - The sender's name, above the message.
 * @prop loading - Shows the typing indicator instead of the content.
 * @prop error - Shows the error message (and a retry button on an assistant's message).
 * @prop error-message - The error text (default "Error generating response").
 * @prop score - The vote: `1`, `-1` or `0` (none).
 * @prop votable - Helpful / not helpful buttons on an assistant's message.
 * @prop copyable - A copy button on an assistant's message.
 * @prop editable - An edit button on a user's message.
 * @prop message-id - Identifies the message in its events.
 * @prop animation - `words` (default: new text appears word by word), `fade` or `none`. Reduced motion shows it at once.
 * @event pf-copy - Copy was pressed, before the clipboard write: `{ messageId, content }`. Bubbles out of a thread.
 * @event pf-vote - A vote button was pressed: `{ messageId, score }`, the new score (pressing the current vote clears it). Bubbles.
 * @event pf-retry - Retry was pressed on an error: `{ messageId }`. Bubbles.
 * @event pf-edit - Edit was pressed: `{ messageId, content }`. Bubbles.
 * @cssprop --pf-prompt-bubble - The user's bubble background.
 * @csspart message, name, bubble, content, actions, error
 */
export class PfPromptMessage extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    sender: { reflect: true },
    content: {},
    name: {},
    loading: { type: Boolean, reflect: true },
    error: { type: Boolean, reflect: true },
    errorMessage: { attribute: 'error-message' },
    score: { type: Number },
    votable: { type: Boolean },
    copyable: { type: Boolean },
    editable: { type: Boolean },
    messageId: { attribute: 'message-id' },
    animation: {},
    _shown: { state: true },
    _copied: { state: true },
  };
  declare sender: PromptRole;
  declare content: string;
  declare name: string | undefined;
  declare loading: boolean;
  declare error: boolean;
  declare errorMessage: string | undefined;
  declare score: PromptScore;
  declare votable: boolean;
  declare copyable: boolean;
  declare editable: boolean;
  declare messageId: string | undefined;
  declare animation: PromptAnimation;
  /** The text shown so far while words are revealed. */
  declare _shown: string;
  declare _copied: boolean;

  /** The whole text queued so far, to tell more streamed text from a different message. */
  #target = '';
  #words: string[] = [];
  #timer: ReturnType<typeof setTimeout> | undefined;
  #copyTimer: ReturnType<typeof setTimeout> | undefined;

  static override styles = css`
    :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: flex; font-size: 0.9375rem; width: 100%; }
    :host([hidden]) { display: none; }
    .message { display: flex; flex: 1; flex-direction: column; gap: 0.25rem; min-width: 0; }
    :host([sender='user']) .message { align-items: flex-end; }
    .name { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.8125rem; }
    :host([sender='user']) .name { align-self: flex-end; }
    .bubble { border-radius: 0.5rem; line-height: 1.6; max-width: 100%; overflow-wrap: anywhere; }
    :host([sender='user']) .bubble { background: var(--pf-prompt-bubble, var(--token-surface-1, var(--surface2, color-mix(in srgb, currentColor 8%, transparent)))); padding: 0.5rem 0.75rem; white-space: pre-wrap; }
    :host([loading]) .bubble { animation: pulse 1.6s ease-in-out infinite; }
    .fade { animation: fade 0.6s ease-out; }
    .error { color: var(--token-text-error, var(--pf-error-color, #b91c1c)); margin: 0; }
    .content > :first-child, .md > :first-child { margin-top: 0; }
    .content > :last-child, .md > :last-child { margin-bottom: 0; }
    .md :is(p, ul, ol, pre, blockquote, .table, h1, h2, h3, h4, h5, h6) { margin: 0.625em 0; }
    .md :is(h1, h2, h3, h4, h5, h6) { font-size: 1em; font-weight: 600; line-height: 1.4; }
    .md :is(h1, h2) { font-size: 1.125em; }
    .md :is(ul, ol) { padding-inline-start: 1.25em; }
    .md li + li { margin-top: 0.25em; }
    .md a { color: var(--token-text-link, var(--accent-pri, inherit)); }
    .md code { background: color-mix(in srgb, currentColor 8%, transparent); border-radius: 0.25rem; font-family: var(--font-family-mono, ui-monospace, monospace); font-size: 0.875em; padding: 0.1em 0.3em; }
    .md pre { background: color-mix(in srgb, currentColor 6%, transparent); border-radius: 0.375rem; overflow-x: auto; padding: 0.75em; }
    .md pre code { background: none; padding: 0; }
    .md blockquote { border-inline-start: 3px solid color-mix(in srgb, currentColor 20%, transparent); margin-inline: 0; padding-inline-start: 0.75em; }
    .md hr { border: 0; border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent); }
    .md .table { overflow-x: auto; }
    .md table { border-collapse: collapse; font-size: 0.875em; }
    .md :is(th, td) { border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent); padding: 0.375em 0.75em; text-align: start; }
    .actions { display: flex; gap: 0.125rem; justify-content: flex-end; }
    .actions:empty { display: none; }
    .action { align-items: center; background: none; border: 0; border-radius: 0.375rem; color: var(--token-text-muted, var(--subtext-color, inherit)); cursor: pointer; display: inline-flex; height: 1.75rem; justify-content: center; padding: 0; width: 1.75rem; }
    .action:hover, .action[aria-pressed='true'] { background: color-mix(in srgb, currentColor 10%, transparent); color: var(--token-text-foreground, var(--text-color, inherit)); }
    .action:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
    .action svg { height: 1rem; width: 1rem; }
    .flip { transform: rotate(180deg); }
    .tipped { position: relative; display: inline-flex; }
    .tip { background: var(--pf-tooltip-bg, var(--token-surface-overlay, color-mix(in srgb, var(--token-text-foreground, var(--text-color, #111)) 90%, transparent))); border-radius: 0.25rem; bottom: calc(100% + 0.25rem); color: var(--pf-tooltip-fg, var(--token-text-inv, var(--body-background-color, #fff))); font-size: 0.75rem; left: 50%; opacity: 0; padding: 0.125rem 0.375rem; pointer-events: none; position: absolute; transform: translateX(-50%); transition: opacity 120ms; white-space: nowrap; z-index: 1; }
    .tipped:hover .tip, .action:focus-visible + .tip { opacity: 1; transition-delay: 300ms; }
    .quiet .tip { opacity: 0 !important; }
    .sr { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
    .typing { align-items: center; display: inline-flex; gap: 0.25rem; height: 1.5em; }
    .typing i { animation: dot 1.2s ease-in-out infinite; background: currentColor; border-radius: 50%; height: 0.4em; opacity: 0.35; width: 0.4em; }
    .typing i:nth-child(2) { animation-delay: 0.15s; }
    .typing i:nth-child(3) { animation-delay: 0.3s; }
    @keyframes dot { 30% { opacity: 1; transform: translateY(-0.2em); } }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pulse { 50% { opacity: 0.6; } }
    @media (prefers-reduced-motion: reduce) { .fade, .typing i, :host([loading]) .bubble { animation: none; } }
  `;

  constructor() {
    super();
    this.sender = 'user';
    this.content = '';
    this.loading = false;
    this.error = false;
    this.score = 0;
    this.votable = false;
    this.copyable = false;
    this.editable = false;
    this.animation = 'words';
    this._shown = '';
    this._copied = false;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#timer);
    clearTimeout(this.#copyTimer);
    this.#timer = undefined;
    if (this.#words.length) this._shown = this.#target;
    this.#words = [];
  }

  /** Words are revealed for an assistant's message with `animation="words"` and motion allowed. */
  get #revealing(): boolean {
    return this.sender === 'assistant' && this.animation === 'words' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('content') || changed.has('animation') || changed.has('sender')) {
      const content = this.content ?? '';
      if (!this.#revealing) this.#reset(content);
      else this.#queue(content);
    }
  }

  #reset(content: string): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#words = [];
    this.#target = content;
    this._shown = content;
  }

  /** Queues the new words: text that extends what's there adds to the reveal; other text starts again. */
  #queue(content: string): void {
    const extends_ = content.startsWith(this.#target);
    const added = extends_ ? content.slice(this.#target.length) : content;
    if (!extends_) {
      this._shown = '';
      this.#words = [];
    }
    this.#target = content;
    // Keep the whitespace with each word, so line breaks (and Markdown) survive the reveal.
    this.#words.push(...(added.match(/\s*\S+|\s+$/g) ?? []));
    if (!this.#timer && this.#words.length) this.#timer = setTimeout(this.#next, 30);
  }

  #next = (): void => {
    const word = this.#words.shift();
    if (word !== undefined) this._shown += word;
    this.#timer = this.#words.length ? setTimeout(this.#next, 30 + Math.random() * 30) : undefined;
  };

  /** Fires a bubbling, composed event. */
  #emit(type: string, detail: object): boolean {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  #copy = async (): Promise<void> => {
    this.#emit('pf-copy', { messageId: this.messageId, content: this.content });
    try {
      await copyText(this.content);
      this._copied = true;
      clearTimeout(this.#copyTimer);
      this.#copyTimer = setTimeout(() => (this._copied = false), 2000);
    } catch {
      // The page may copy on pf-copy itself; there's nothing to confirm here.
    }
  };

  #vote(score: PromptScore): void {
    const next: PromptScore = this.score === score ? 0 : score;
    this.#emit('pf-vote', { messageId: this.messageId, score: next });
  }

  #action(name: string, label: string, svg: TemplateResult, onClick: () => void, pressed?: boolean): TemplateResult {
    return html`<span class="tipped"><button type="button" class="action" data-name="${name}-button" aria-label=${label}
      aria-pressed=${pressed === undefined ? nothing : String(pressed)} @click=${onClick}>${svg}</button><span class="tip" aria-hidden="true">${label}</span></span>`;
  }

  /** Esc hides the labels until the pointer or focus moves on (hover text must be dismissible). */
  #hideTips = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') (event.currentTarget as HTMLElement).classList.add('quiet');
  };

  #showTips = (event: Event): void => {
    (event.currentTarget as HTMLElement).classList.remove('quiet');
  };

  #renderActions(): TemplateResult | typeof nothing {
    if (this.loading) return nothing;
    const assistant = this.sender === 'assistant';
    return html`<div class="actions" part="actions" data-name="message-actions" @keydown=${this.#hideTips} @pointerleave=${this.#showTips} @focusout=${this.#showTips}>${[
      !assistant && this.editable ? this.#action('edit', this.#i18n.t.edit, icon(ICONS.edit), () => this.#emit('pf-edit', { messageId: this.messageId, content: this.content })) : nothing,
      assistant && this.votable && !this.error ? this.#action('vote-up', this.#i18n.t.helpful, icon(ICONS.up, this.score === 1), () => this.#vote(1), this.score === 1) : nothing,
      assistant && this.votable && !this.error ? this.#action('vote-down', this.#i18n.t.notHelpful, icon(ICONS.up, this.score === -1, true), () => this.#vote(-1), this.score === -1) : nothing,
      assistant && this.copyable && !this.error && this.content ? this.#action('copy', this._copied ? this.#i18n.t.copied : this.#i18n.t.copy, icon(this._copied ? ICONS.check : ICONS.copy), this.#copy) : nothing,
      assistant && this.error ? this.#action('retry', this.#i18n.t.retry, icon(ICONS.retry), () => this.#emit('pf-retry', { messageId: this.messageId })) : nothing,
    ]}</div>`;
  }

  #renderContent(): TemplateResult {
    if (this.loading) {
      return html`<span class="typing" role="status" aria-label=${this.name ? format(this.#i18n.t.isTyping, { name: this.name }) : this.#i18n.t.typing} data-name="loading-content"
        ><i></i><i></i><i></i></span>`;
    }
    if (this.error) return html`<p class="error" part="error" data-name="error-content">${this.errorMessage || this.#i18n.t.responseError}</p>`;
    const text = this.sender === 'assistant' ? html`<div class="md">${renderMarkdown(this._shown)}</div>` : this._shown;
    return html`<div class="content ${this.animation === 'none' ? '' : 'fade'}" part="content" data-name="message-content"><slot></slot>${text}</div>`;
  }

  protected override render() {
    return html`<div class="message" part="message" data-name="message-container">
      ${this.name ? html`<span class="name" part="name" data-name="message-name">${this.name}</span>` : nothing}
      <div class="bubble" part="bubble">${this.#renderContent()}</div>
      ${this.#renderActions()}
    </div>`;
  }
}

if (!customElements.get('pf-prompt-message')) customElements.define('pf-prompt-message', PfPromptMessage);

declare global {
  interface HTMLElementTagNameMap {
    'pf-prompt-message': PfPromptMessage;
  }
}
