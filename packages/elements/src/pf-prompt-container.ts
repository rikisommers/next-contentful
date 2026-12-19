import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { type PromptAnimation, type PromptMessage, type PromptRole } from './pf-prompt-message';
import { type PfPromptInput } from './pf-prompt-input';
import './pf-prompt-input';
import './pf-prompt-thread';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { promptContainer } from './messages/prompt-container';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...promptContainer };

let nextId = 0;

/**
 * @category Prompt
 * @description A whole conversation with an assistant: an optional New thread button, the
 * thread and the message box. Sending adds the user's message to `messages` and fires
 * `pf-submit`; the page answers with `addMessage('assistant', …)` and streams with
 * `appendToLastMessage()`, setting `loading` while it waits. Sending is held until the answer
 * starts (or `loading` ends), and the stop button fires `pf-stop`.
 * @slot header - Above the thread.
 * @slot footer - Under the message box.
 * @slot empty - Shown before the first message.
 * @slot message-<id> - The page's own content inside the message with that `id` (a rich answer, such as
 * blocks or tiles), shown before its text. Passed on to the thread.
 * @prop messages - `PromptMessage[]` (see `pf-prompt-thread`). Property only.
 * @prop placeholder - The message box's placeholder (default "Type your message here...").
 * @prop assistant-name - The assistant's name over its messages.
 * @prop error-text - The message when the text is too long.
 * @prop loading - An answer is coming: the assistant types, the box's button stops.
 * @prop disabled - No sending.
 * @prop no-new-thread - Leaves out the New thread button.
 * @prop new-thread-label - The button's text (default "New thread").
 * @prop max-message-length - The longest message (default 2000).
 * @prop no-vote, no-copy, editable, animation - Passed to the thread.
 * @event pf-submit - A message was sent and added: `{ value }`.
 * @event pf-stop - The stop button was pressed.
 * @event pf-new-thread - The thread was cleared.
 * @event pf-copy, pf-vote, pf-retry, pf-edit - From the messages, with `{ messageId, … }`. Edit also puts the text back in the box.
 * @csspart header, thread, input
 */
export class PfPromptContainer extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    messages: { attribute: false },
    placeholder: {},
    assistantName: { attribute: 'assistant-name' },
    errorText: { attribute: 'error-text' },
    loading: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    noNewThread: { type: Boolean, attribute: 'no-new-thread' },
    newThreadLabel: { attribute: 'new-thread-label' },
    maxMessageLength: { type: Number, attribute: 'max-message-length' },
    noVote: { type: Boolean, attribute: 'no-vote' },
    noCopy: { type: Boolean, attribute: 'no-copy' },
    editable: { type: Boolean },
    animation: {},
    _sendEnabled: { state: true },
  };
  declare messages: PromptMessage[];
  declare placeholder: string | undefined;
  declare assistantName: string | undefined;
  declare errorText: string | undefined;
  declare loading: boolean;
  declare disabled: boolean;
  declare noNewThread: boolean;
  declare newThreadLabel: string | undefined;
  declare maxMessageLength: number;
  declare noVote: boolean;
  declare noCopy: boolean;
  declare editable: boolean;
  declare animation: PromptAnimation;
  declare _sendEnabled: boolean;

  static override styles = css`
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: hidden; width: 100%; }
    :host([hidden]) { display: none; }
    .header { display: flex; justify-content: flex-end; padding-bottom: 1rem; }
    .new { background: none; border: 1px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); border-radius: 0.375rem; color: var(--token-state-active-accent, var(--accent-pri, inherit)); cursor: pointer; font: inherit; font-size: 0.875rem; padding: 0.375rem 0.75rem; }
    .new:disabled { cursor: default; opacity: 0.5; }
    .new:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
    pf-prompt-thread { flex: 1; min-height: 0; }
    .foot { display: flex; flex-direction: column; gap: 0.25rem; padding-top: 0.5rem; }
  `;

  constructor() {
    super();
    this.messages = [];
    this.loading = false;
    this.disabled = false;
    this.noNewThread = false;
    this.maxMessageLength = 2000;
    this.noVote = false;
    this.noCopy = false;
    this.editable = false;
    this.animation = 'words';
    this._sendEnabled = true;
    this.addEventListener('pf-vote', this.#onVote);
    this.addEventListener('pf-edit', this.#onEdit);
  }

  get #input(): PfPromptInput | null {
    return this.renderRoot.querySelector('pf-prompt-input');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Sending is held from a sent message until the answer starts, or loading ends.
    const last = this.messages?.[this.messages.length - 1];
    if (changed.has('messages') && last?.role === 'assistant') this._sendEnabled = true;
    if (changed.has('loading') && changed.get('loading') && !this.loading) this._sendEnabled = true;
  }

  /** Adds a message to the end of the thread. */
  async addMessage(role: PromptRole, content: string): Promise<void> {
    this.messages = [...this.messages, { id: `m${Date.now()}-${nextId++}`, role, content }];
    await this.updateComplete;
  }

  /** Adds text to the assistant's last message, as an answer streams in; false if the last message isn't the assistant's. */
  async appendToLastMessage(content: string): Promise<boolean> {
    const last = this.messages[this.messages.length - 1];
    if (!last || last.role !== 'assistant') return false;
    this.messages = [...this.messages.slice(0, -1), { ...last, content: last.content + content }];
    await this.updateComplete;
    return true;
  }

  /** Clears the conversation and fires `pf-new-thread`. */
  async newThread(): Promise<void> {
    this.messages = [];
    this._sendEnabled = true;
    const input = this.#input;
    if (input) input.value = '';
    this.dispatchEvent(new CustomEvent('pf-new-thread', { bubbles: true, composed: true }));
    await this.focusInput();
  }

  /** Allows or holds sending. */
  async setSendEnabled(enabled: boolean): Promise<void> {
    this._sendEnabled = enabled;
  }

  /** Focuses the message box. */
  async focusInput(): Promise<void> {
    await this.updateComplete;
    this.#input?.focus();
  }

  #onSubmit = (event: Event): void => {
    // The input's event stops here; the container fires its own once the message is added.
    event.stopPropagation();
    const value = (event as CustomEvent<{ value: string }>).detail.value.trim();
    if (!value || this.disabled || this.loading || !this._sendEnabled) {
      event.preventDefault();
      return;
    }
    this._sendEnabled = false;
    this.addMessage('user', value).then(() => {
      this.dispatchEvent(new CustomEvent('pf-submit', { detail: { value }, bubbles: true, composed: true }));
    });
  };

  #onVote = (event: Event): void => {
    const { messageId, score } = (event as CustomEvent<{ messageId: string; score: PromptMessage['score'] }>).detail;
    this.messages = this.messages.map((m) => (m.id === messageId ? { ...m, score } : m));
  };

  #onEdit = (event: Event): void => {
    const input = this.#input;
    if (!input) return;
    input.value = (event as CustomEvent<{ content: string }>).detail.content;
    this.focusInput();
  };

  protected override render() {
    return html`
      ${this.noNewThread
        ? nothing
        : html`<div class="header" part="header"><button type="button" class="new" data-name="new-thread-button" ?disabled=${this.loading || this.disabled}
            @click=${() => this.newThread()}>${(this.newThreadLabel ?? this.#i18n.t.newThread)}</button></div>`}
      <slot name="header"></slot>
      <pf-prompt-thread part="thread" data-name="container-thread"
        .messages=${this.messages}
        ?loading=${this.loading}
        assistant-name=${this.assistantName || nothing}
        ?no-vote=${this.noVote}
        ?no-copy=${this.noCopy}
        ?editable=${this.editable}
        animation=${this.animation}><slot name="empty" slot="empty"></slot>${(this.messages ?? []).map(
          (m) => html`<slot name=${`message-${m.id}`} slot=${`message-${m.id}`}></slot>`
        )}</pf-prompt-thread>
      <div class="foot">
        <pf-prompt-input part="input" data-name="prompt-container-input"
          placeholder=${(this.placeholder ?? this.#i18n.t.typeMessage)}
          ?in-progress=${this.loading}
          ?disabled=${this.disabled}
          max-length=${this.maxMessageLength}
          error-text=${this.errorText || nothing}
          @pf-submit=${this.#onSubmit}></pf-prompt-input>
        <slot name="footer"></slot>
      </div>
    `;
  }
}

if (!customElements.get('pf-prompt-container')) customElements.define('pf-prompt-container', PfPromptContainer);

declare global {
  interface HTMLElementTagNameMap {
    'pf-prompt-container': PfPromptContainer;
  }
}
