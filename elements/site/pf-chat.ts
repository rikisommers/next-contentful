import { html, nothing, type TemplateResult } from 'lit';
import 'pf-elements/pf-prompt-container';
import 'pf-elements/pf-message';
import type { PfPromptContainer } from 'pf-elements/pf-prompt-container';
import { PfElement } from './base';
import './pf-answer';
import { CANVAS_PATH, chat as pageChat, isStreaming, type Chat, type ChatAnswer, type ChatMessage } from '../../lib/chat';
import type { Issue } from '../../lib/a2ui/surface';

/** A window this narrow (a phone, as `pf-sidebar` reckons it) has no room beside the chat: answers stay in it. */
const NARROW = '(max-width: 40rem)';

const IS_DEV = process.env.NODE_ENV === 'development';

/** What grounding left out of an answer, listed under it once it's complete. Development only. */
export function issuesTemplate(answer: ChatAnswer): TemplateResult | typeof nothing {
  if (!IS_DEV || !answer.issues.length || isStreaming(answer)) return nothing;
  return html`<pf-message type="warning" heading="Left out by grounding (development only)" style="display:block;margin-top:.75rem">
    <ul style="margin:0;padding-inline-start:1.25rem">${answer.issues.map((i) => html`<li>${i}</li>`)}</ul>
  </pf-message>`;
}

/**
 * @category Renderers
 * @description The site's chat (the live chat, #172), in the app's sidebar: a
 * `pf-prompt-container` over the chat state in `lib/chat.ts`. On a wide window an answer goes to
 * the canvas page (`/ask`): asking or pressing "Show on the canvas" fires a cancelable
 * `pf-navigate` there, which the app routes. On a phone the chat replaces the canvas: each answer
 * is drawn inside its message as a `pf-answer`. Answers come from the agent (live) or, in the
 * development mock-up, from saved answers: the app sets which (`chat.configure`).
 * @prop chat - The chat state (default the page's, `chat` from `lib/chat.ts`).
 * @event pf-navigate - `detail.href` is the canvas page; cancel it to route it yourself.
 */
export class PfChat extends PfElement {
  static override properties = { chat: { attribute: false }, _narrow: { state: true } };
  declare chat: Chat;
  declare _narrow: boolean;
  #media: MediaQueryList | undefined;
  #unsubscribe: (() => void) | undefined;

  constructor() {
    super();
    this.chat = pageChat;
    this._narrow = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#media = matchMedia(NARROW);
    this._narrow = this.#media.matches;
    this.#media.addEventListener('change', this.#onMedia);
    this.#unsubscribe = this.chat.subscribe(() => this.requestUpdate());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#media?.removeEventListener('change', this.#onMedia);
    this.#unsubscribe?.();
  }

  #onMedia = (e: MediaQueryListEvent): void => {
    this._narrow = e.matches;
  };

  /** On a wide window, shows the canvas page (the app routes it; else the browser goes there). */
  #toCanvas(): void {
    if (this._narrow || location.pathname === CANVAS_PATH) return;
    const event = new CustomEvent('pf-navigate', { detail: { href: CANVAS_PATH }, bubbles: true, composed: true, cancelable: true });
    if (this.dispatchEvent(event)) location.assign(CANVAS_PATH);
  }

  #ask(question: string, added = false): void {
    this.chat.ask(question, { added });
    this.#toCanvas();
  }

  #onSubmit = (event: CustomEvent<{ value: string }>): void => {
    // The box added the visitor's message: keep the chat's copy in step.
    this.chat.setMessages([...(event.currentTarget as PfPromptContainer).messages] as ChatMessage[]);
    this.#ask(event.detail.value, true);
  };

  #show(id: string): void {
    this.chat.select(id);
    this.#toCanvas();
  }

  #empty(): TemplateResult {
    const { starters, failed } = this.chat.state;
    if (failed) return html`<pf-message slot="empty" type="error">${failed}</pf-message>`;
    return html`<div slot="empty" style="display:flex;flex-direction:column;gap:.75rem;align-items:flex-start">
      <p style="margin:0">${starters.length ? 'Ask about the work, or try one of these:' : 'Ask about the work.'}</p>
      ${starters.map((q) => html`<pf-button variant="secondary" size="sm" @click=${() => this.#ask(q)}>${q}</pf-button>`)}
    </div>`;
  }

  #inMessage(answer: ChatAnswer): TemplateResult {
    const { selected } = this.chat.state;
    if (!this._narrow) {
      const on = answer.id === selected;
      return html`<pf-button slot=${`message-${answer.id}`} size="sm" variant=${on ? 'primary' : 'secondary'} aria-pressed=${String(on)}
        @click=${() => this.#show(answer.id)}>${on ? 'On the canvas' : 'Show on the canvas'}</pf-button>`;
    }
    return html`<div slot=${`message-${answer.id}`}>
      <pf-answer .messages=${answer.all.slice(0, answer.applied)} .articles=${answer.articles} catalog-id=${answer.catalogId}
        heading=${answer.question} ?loading=${isStreaming(answer)}
        @pf-issues=${(e: CustomEvent<Issue[]>) => this.chat.setIssues(answer.id, e.detail)}></pf-answer>
      ${issuesTemplate(answer)}
    </div>`;
  }

  override render() {
    const { mode, data, messages, answers, waiting } = this.chat.state;
    const ready = mode === 'live' || (mode === 'mock' && !!data);
    const note = mode === 'live' ? "Questions aren't saved. Answers are written by AI from the published work, and can be wrong." : "Questions aren't saved. Saved answers (mock-up).";
    const last = messages.filter((m) => m.role === 'user').at(-1)?.content ?? '';
    return html`<pf-prompt-container style="display:flex;height:100%;min-height:0" no-vote .messages=${messages} ?loading=${waiting} max-message-length="300"
      ?disabled=${!ready} @pf-submit=${this.#onSubmit} @pf-stop=${() => this.chat.stop()} @pf-new-thread=${() => this.chat.newThread()}
      @pf-retry=${() => last && this.#ask(last, true)}>
      ${this.#empty()}
      ${answers.map((a) => this.#inMessage(a))}
      <p slot="footer" style="font-size:.75rem;margin:0;opacity:.7">${note}</p>
    </pf-prompt-container>`;
  }
}
if (!customElements.get('pf-chat')) customElements.define('pf-chat', PfChat);

declare global {
  interface HTMLElementTagNameMap {
    'pf-chat': PfChat;
  }
}
