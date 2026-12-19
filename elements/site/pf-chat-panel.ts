import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import 'pf-elements/pf-dialog';
import 'pf-elements/pf-prompt-container';
import 'pf-elements/pf-resizable';
import 'pf-elements/pf-message';
import type { PfPromptContainer } from 'pf-elements/pf-prompt-container';
import type { PromptMessage } from 'pf-elements/pf-prompt-message';
import { PfElement } from './base';
import './pf-answer';
import type { A2uiMessage, Issue } from '../../lib/a2ui/surface';
import type { ArticleSummary } from '../../lib/blocks/types';
import type { ChatFixture } from '../../lib/a2ui/fixtures';

/** What the panel replays and grounds against: `/api/chat/fixtures` (development only). */
export interface ChatData {
  catalogId: string;
  articles: Record<string, ArticleSummary>;
  fixtures: ChatFixture[];
}

/** One answer: the question, the messages applied so far, and whether more are coming. */
interface Answer {
  id: string;
  question: string;
  all: A2uiMessage[];
  applied: number;
  issues: Issue[];
}

export type ChatView = 'chat' | 'canvas';

/** The errors the real chat shows, tried by a word in the question (the API sends them in step 2). */
const ERRORS: Record<string, string> = {
  limit: 'Too many questions. Try again in a few minutes.',
  busy: 'Busy right now. Try again shortly.',
  declined: "That question can't be answered here.",
};
const NO_FIXTURE = 'This mock-up only has saved answers for the suggested questions. Real answers come when the chat is connected to the agent.';

/** Below this window width (a phone) only the chat view is offered: two columns don't fit. */
const CANVAS_VIEW_MIN = 720;
const WIDTH = { chat: 420, canvas: 1040 };

let next = 0;
const uid = () => `chat-${Date.now().toString(36)}-${next++}`;

/**
 * @category Renderers
 * @description The site's chat panel (the live chat, #172): a resizable `pf-side-panel` holding a
 * `pf-prompt-container`. Each answer is a `pf-answer` (its blocks as tiles on a `pf-canvas`):
 * inside its message in the chat view, or beside the thread in the canvas view (windows 720px
 * and wider), where a new question replaces the canvas and pressing an earlier answer brings its
 * tiles back. Step 1b replays saved answers (`lib/a2ui/fixtures.ts`) one message at a time, the
 * way a stream would arrive; nothing calls the agent. What grounding leaves out is listed under
 * the answer. Open it with `openChat()` (`lib/chat.ts`), which keeps one panel on `body` so it
 * stays open across page changes.
 * @prop open - Reflected.
 * @prop view - `chat` (default) or `canvas`.
 * @prop data - The saved answers and case studies; fetched from `src` on first open if unset.
 * @prop src - Where the data comes from (default `/api/chat/fixtures`).
 * @prop pace - Milliseconds between replayed messages (default 600).
 * @event pf-chat-toggle - On `window`: opened or closed, `detail.open` (the Ask button mirrors it).
 */
export class PfChatPanel extends PfElement {
  static override properties = {
    open: { type: Boolean, reflect: true },
    view: {},
    data: { attribute: false },
    src: {},
    pace: { type: Number },
    _messages: { state: true },
    _answers: { state: true },
    _selected: { state: true },
    _waiting: { state: true },
    _failed: { state: true },
    _width: { state: true },
    _roomy: { state: true },
  };
  declare open: boolean;
  declare view: ChatView;
  declare data: ChatData | undefined;
  declare src: string;
  declare pace: number;
  declare _messages: PromptMessage[];
  declare _answers: Map<string, Answer>;
  declare _selected: string | undefined;
  declare _waiting: boolean;
  declare _failed: string | undefined;
  declare _width: number | undefined;
  declare _roomy: boolean;

  #timers: ReturnType<typeof setTimeout>[] = [];
  #media: MediaQueryList | undefined;

  constructor() {
    super();
    this.open = false;
    this.view = 'chat';
    this.src = '/api/chat/fixtures';
    this.pace = 600;
    this._messages = [];
    this._answers = new Map();
    this._waiting = false;
    this._roomy = true;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#media = matchMedia(`(min-width: ${CANVAS_VIEW_MIN}px)`);
    this._roomy = this.#media.matches;
    this.#media.addEventListener('change', this.#onMedia);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#media?.removeEventListener('change', this.#onMedia);
    this.#clearTimers();
  }

  #onMedia = (e: MediaQueryListEvent): void => {
    this._roomy = e.matches;
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('open') && this.open && !this.data && !this._failed) void this.#load();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('open') && (this.hasUpdated || this.open)) {
      window.dispatchEvent(new CustomEvent('pf-chat-toggle', { detail: { open: this.open } }));
    }
  }

  async #load(): Promise<void> {
    try {
      const res = await fetch(this.src);
      if (!res.ok) throw new Error(String(res.status));
      this.data = (await res.json()) as ChatData;
    } catch {
      this._failed = "The saved answers couldn't be loaded. Is the development server running?";
    }
  }

  get #chat(): PfPromptContainer | null {
    return this.querySelector('pf-prompt-container');
  }

  #clearTimers(): void {
    this.#timers.forEach(clearTimeout);
    this.#timers = [];
  }

  #later(fn: () => void, ms: number): void {
    this.#timers.push(setTimeout(fn, ms));
  }

  #push(...messages: PromptMessage[]): void {
    this._messages = [...this._messages, ...messages];
  }

  /** A question from the box or a starter: answered from the saved answers, replayed message by message. */
  #answer(question: string): void {
    this._waiting = true;
    this.#later(() => {
      this._waiting = false;
      const word = Object.keys(ERRORS).find((w) => question.toLowerCase().includes(w));
      const fixture = this.data?.fixtures.find((f) => f.question.toLowerCase() === question.trim().toLowerCase());
      if (word) {
        this.#push({ id: uid(), role: 'assistant', content: '', error: true, errorMessage: ERRORS[word] });
      } else if (!fixture) {
        this.#push({ id: uid(), role: 'assistant', content: NO_FIXTURE });
      } else {
        this.#replay(question, fixture.messages);
      }
    }, 500);
  }

  #replay(question: string, all: A2uiMessage[]): void {
    const answer: Answer = { id: uid(), question, all, applied: 0, issues: [] };
    this.#push({ id: answer.id, role: 'assistant', content: '' });
    this._answers = new Map(this._answers).set(answer.id, answer);
    this._selected = answer.id;
    const step = (): void => {
      this.#update(answer.id, { applied: answer.applied + 1 });
      const current = this._answers.get(answer.id);
      if (current && current.applied < current.all.length) this.#later(step, this.pace);
    };
    this.#later(step, this.pace / 2);
  }

  #update(id: string, patch: Partial<Answer>): void {
    const answer = this._answers.get(id);
    if (!answer) return;
    Object.assign(answer, patch);
    this._answers = new Map(this._answers);
  }

  #onSubmit = (event: CustomEvent<{ value: string }>): void => {
    // The container added the visitor's message; keep the panel's copy in step.
    this._messages = [...(event.currentTarget as PfPromptContainer).messages];
    this.#answer(event.detail.value);
  };

  #onStop = (): void => {
    this.#clearTimers();
    this._waiting = false;
    for (const answer of this._answers.values()) {
      if (answer.applied >= answer.all.length) continue;
      answer.all = answer.all.slice(0, answer.applied);
      this._messages = this._messages.map((m) => (m.id === answer.id ? { ...m, content: 'Stopped before the answer was finished.' } : m));
    }
    this._answers = new Map(this._answers);
  };

  #onNewThread = (): void => {
    this.#onStop();
    this._messages = [];
    this._answers = new Map();
    this._selected = undefined;
  };

  #starter(question: string): void {
    this.#push({ id: uid(), role: 'user', content: question });
    this.#answer(question);
  }

  #setView(view: ChatView): void {
    this.view = view;
    this._width = WIDTH[view];
  }

  #onToggle = (event: CustomEvent<{ open: boolean }>): void => {
    if (event.target === event.currentTarget) this.open = event.detail.open;
  };

  #issues(answer: Answer): TemplateResult | typeof nothing {
    if (!answer.issues.length || answer.applied < answer.all.length) return nothing;
    return html`<pf-message type="warning" heading="Left out by grounding (development only)" style="margin-top:.75rem">
      <ul style="margin:0;padding-inline-start:1.25rem">${answer.issues.map((i) => html`<li>${i}</li>`)}</ul>
    </pf-message>`;
  }

  #canvas(answer: Answer, layout: 'column' | 'grid'): TemplateResult {
    const data = this.data;
    return html`<pf-answer .messages=${answer.all.slice(0, answer.applied)} .articles=${data?.articles ?? {}} catalog-id=${data?.catalogId ?? ''}
        heading=${answer.question} layout=${layout} ?loading=${answer.applied < answer.all.length}
        @pf-issues=${(e: CustomEvent<Issue[]>) => {
          if (e.detail.join('\n') !== answer.issues.join('\n')) this.#update(answer.id, { issues: e.detail });
        }}></pf-answer>
      ${this.#issues(answer)}`;
  }

  #empty(): TemplateResult {
    if (this._failed) return html`<pf-message slot="empty" type="error">${this._failed}</pf-message>`;
    const starters = this.data?.fixtures.map((f) => f.question) ?? [];
    return html`<div slot="empty" style="display:flex;flex-direction:column;gap:.75rem;align-items:flex-start">
      <p style="margin:0">Ask about the work, or try one of these:</p>
      ${starters.map((q) => html`<pf-button variant="secondary" size="sm" @click=${() => this.#starter(q)}>${q}</pf-button>`)}
    </div>`;
  }

  #thread(canvasView: boolean): TemplateResult {
    const last = this._messages.filter((m) => m.role === 'user').at(-1)?.content ?? '';
    return html`<pf-prompt-container style="flex:1;min-height:0" no-vote .messages=${this._messages} ?loading=${this._waiting} max-message-length="300"
      ?disabled=${!this.data} @pf-submit=${this.#onSubmit} @pf-stop=${this.#onStop} @pf-new-thread=${this.#onNewThread}
      @pf-retry=${() => last && this.#answer(last)}>
      ${this.#empty()}
      ${[...this._answers.values()].map((a) =>
        canvasView
          ? html`<pf-button slot=${`message-${a.id}`} size="sm" variant=${a.id === this._selected ? 'primary' : 'secondary'}
              aria-pressed=${String(a.id === this._selected)} @click=${() => (this._selected = a.id)}>
              ${a.id === this._selected ? 'On the canvas' : 'Show on the canvas'}</pf-button>`
          : html`<div slot=${`message-${a.id}`}>${this.#canvas(a, 'column')}</div>`
      )}
      <p slot="footer" style="font-size:.75rem;margin:0;opacity:.7">Questions aren't saved. Saved answers (mock-up).</p>
    </pf-prompt-container>`;
  }

  override render() {
    const canvasView = this.view === 'canvas' && this._roomy;
    const selected = this._selected ? this._answers.get(this._selected) : undefined;
    const toggle = this._roomy
      ? html`<pf-button slot="actions" size="sm" variant="transparent" aria-pressed=${String(canvasView)}
          @click=${() => this.#setView(canvasView ? 'chat' : 'canvas')}>${canvasView ? 'Chat view' : 'Canvas view'}</pf-button>`
      : nothing;
    return html`<pf-side-panel ?open=${this.open} resizable heading="Ask" .width=${this._width ?? WIDTH[canvasView ? 'canvas' : 'chat']}
      @pf-toggle=${this.#onToggle} @pf-resize=${(e: CustomEvent<{ width: number }>) => (this._width = e.detail.width)}>
      ${toggle}
      ${canvasView
        ? html`<pf-resizable direction="horizontal" style="flex:1;min-height:0">
            <pf-resizable-panel id="chat-thread" default-size="38" min-size="25">${this.#thread(true)}</pf-resizable-panel>
            <pf-resizable-handle label="Resize the conversation"></pf-resizable-handle>
            <pf-resizable-panel id="chat-canvas" min-size="35" style="overflow:auto;padding-inline-start:1rem">
              ${selected ? this.#canvas(selected, 'grid') : html`<p>Answers show here.</p>`}
            </pf-resizable-panel>
          </pf-resizable>`
        : this.#thread(false)}
    </pf-side-panel>`;
  }
}
if (!customElements.get('pf-chat-panel')) customElements.define('pf-chat-panel', PfChatPanel);

declare global {
  interface HTMLElementTagNameMap {
    'pf-chat-panel': PfChatPanel;
    'pf-answer': import('./pf-answer').PfAnswer;
  }
}
