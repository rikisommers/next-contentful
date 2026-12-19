import { css, html, nothing, type PropertyValues } from 'lit';
import { PfComponent } from './component';
import { type PromptAnimation, type PromptMessage, type PromptScore } from './pf-prompt-message';
import './pf-prompt-message';

import { LocaleController } from './i18n';
import { common } from './messages/common';
import { promptThread } from './messages/prompt-thread';

/** The English text this element uses; another language's comes from its registered catalogue. */
const MESSAGES = { ...common, ...promptThread };

/**
 * @category Prompt
 * @description A conversation with an assistant: its `messages` as `pf-prompt-message`s in a
 * scrolling column, a typing indicator while `loading`, and an empty state before the first
 * message. It follows new messages to the bottom, and keeps votes in `messages`. Messages loaded
 * as history show at once; only the assistant's new messages are revealed word by word.
 * @slot empty - Shown while there are no messages.
 * @slot - The page's own messages (`pf-prompt-message`s), after `messages`.
 * @slot message-<id> - The page's own content inside the message with that `id` (a rich answer, such as
 * blocks or tiles), shown before its text. The message keeps its name, actions and animation.
 * @prop messages - `PromptMessage[]`: `{ id, role, content, name?, loading?, error?, errorMessage?, score? }`. Property only.
 * @prop loading - Shows the assistant typing after the messages.
 * @prop no-auto-scroll - Doesn't follow new messages to the bottom.
 * @prop assistant-name - The assistant's name over its messages (default "Assistant").
 * @prop no-vote, no-copy - Leaves out the vote and copy buttons on the assistant's messages.
 * @prop editable - An edit button on the user's messages.
 * @prop animation - How the assistant's new messages appear: `words` (default), `fade` or `none`.
 * @prop conversation-id - Change it when `messages` becomes another saved conversation, so its history doesn't animate.
 * @event pf-copy, pf-vote, pf-retry, pf-edit - From the messages, with `{ messageId, … }`. A vote also updates `messages`.
 * @cssprop --pf-prompt-thread-gap - Space between messages (default 1rem).
 * @csspart scroller, messages
 */
export class PfPromptThread extends PfComponent {
  readonly #i18n = new LocaleController(this, MESSAGES);
  static override properties = {
    messages: { attribute: false },
    loading: { type: Boolean },
    noAutoScroll: { type: Boolean, attribute: 'no-auto-scroll' },
    assistantName: { attribute: 'assistant-name' },
    noVote: { type: Boolean, attribute: 'no-vote' },
    noCopy: { type: Boolean, attribute: 'no-copy' },
    editable: { type: Boolean },
    animation: {},
    conversationId: { attribute: 'conversation-id' },
  };
  declare messages: PromptMessage[];
  declare loading: boolean;
  declare noAutoScroll: boolean;
  declare assistantName: string | undefined;
  declare noVote: boolean;
  declare noCopy: boolean;
  declare editable: boolean;
  declare animation: PromptAnimation;
  declare conversationId: string | undefined;

  /** Ids in the conversation's history: they never animate. */
  #history = new Set<string>();
  /** Ids that arrived later: they keep their animation while they stream in. */
  #live = new Set<string>();
  /** The next `messages` is history (the first set, or after `conversation-id` changes). */
  #pendingHistory = true;

  static override styles = css`
    :host { display: block; height: 100%; min-height: 0; }
    :host([hidden]) { display: none; }
    .scroller { box-sizing: border-box; display: flex; flex-direction: column; gap: var(--pf-prompt-thread-gap, 1rem); height: 100%; overflow-y: auto; scroll-behavior: smooth; }
    .messages { display: flex; flex-direction: column; gap: var(--pf-prompt-thread-gap, 1rem); }
    @media (prefers-reduced-motion: reduce) { .scroller { scroll-behavior: auto; } }
  `;

  constructor() {
    super();
    this.messages = [];
    this.loading = false;
    this.noAutoScroll = false;
    this.noVote = false;
    this.noCopy = false;
    this.editable = false;
    this.animation = 'words';
    this.addEventListener('pf-vote', this.#onVote);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('conversationId') && changed.get('conversationId') !== undefined) this.#pendingHistory = true;
    if (changed.has('messages')) {
      const list = this.messages ?? [];
      if (this.#pendingHistory) {
        if (!list.length && !this.hasUpdated) return;
        this.#pendingHistory = false;
        this.#live.clear();
        this.#history = new Set(list.map((m) => m.id));
      } else {
        for (const m of list) if (!this.#history.has(m.id)) this.#live.add(m.id);
      }
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (!this.noAutoScroll && (changed.has('messages') || changed.has('loading'))) this.scrollToBottom();
  }

  get #scroller(): HTMLElement | null {
    return this.renderRoot.querySelector('.scroller');
  }

  /** Scrolls to the newest message. */
  async scrollToBottom(): Promise<void> {
    await new Promise(requestAnimationFrame);
    const scroller = this.#scroller;
    scroller?.scrollTo({ top: scroller.scrollHeight });
  }

  /** Scrolls the user's last message to the top, so the answer under it has the room. */
  async scrollLastMessageToTop(): Promise<void> {
    await new Promise(requestAnimationFrame);
    const users = this.renderRoot.querySelectorAll('pf-prompt-message[sender="user"]');
    users[users.length - 1]?.scrollIntoView({ block: 'start' });
  }

  /** Keeps a vote in `messages`, so it survives a re-render. */
  #onVote = (event: Event): void => {
    const { messageId, score } = (event as CustomEvent<{ messageId: string; score: PromptScore }>).detail;
    const at = this.messages.findIndex((m) => m.id === messageId);
    if (at < 0) return;
    this.messages = this.messages.map((m, i) => (i === at ? { ...m, score } : m));
  };

  protected override render() {
    const list = this.messages ?? [];
    return html`<div class="scroller" part="scroller" data-name="scroll-container">
      ${list.length
        ? html`<div class="messages" part="messages" data-name="thread-messages-container" role="log" aria-label=${this.#i18n.t.conversation}>
            ${list.map((m, index) => html`<pf-prompt-message
              sender=${m.role}
              .content=${m.content ?? ''}
              name=${(m.role === 'user' ? m.name : m.name || (this.assistantName ?? this.#i18n.t.assistant)) || nothing}
              ?loading=${!!m.loading}
              ?error=${!!m.error}
              error-message=${m.errorMessage || nothing}
              .score=${m.score ?? 0}
              message-id=${m.id}
              ?votable=${!this.noVote}
              ?copyable=${!this.noCopy}
              ?editable=${this.editable}
              animation=${m.role === 'assistant' && this.#live.has(m.id) ? this.animation : 'fade'}
              data-name="message-${index}"><slot name=${`message-${m.id}`}></slot></pf-prompt-message>`)}
            ${this.loading
              ? html`<pf-prompt-message sender="assistant" name=${(this.assistantName ?? this.#i18n.t.assistant)} loading data-name="loading-message"></pf-prompt-message>`
              : nothing}
          </div>`
        : html`<slot name="empty"></slot>`}
      <slot></slot>
    </div>`;
  }
}

if (!customElements.get('pf-prompt-thread')) customElements.define('pf-prompt-thread', PfPromptThread);

declare global {
  interface HTMLElementTagNameMap {
    'pf-prompt-thread': PfPromptThread;
  }
}
