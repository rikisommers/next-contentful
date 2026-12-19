/**
 * A mock app with the chat in its one sidebar (the live chat's layout, #172): a right-hand
 * `pf-sidebar` whose tabs switch between the chat and another tool (the token editor), beside the
 * app's page. The page is a `pf-canvas`: it opens with starting tiles (an About page), and an
 * answer replaces them, its tiles streaming in. Pressing an earlier answer in the thread brings
 * its tiles back. On a phone (a page 640px or narrower) there's no sidebar: Ask opens the chat as
 * a screen of its own in place of the page, answers stream inside their messages, and Back
 * returns to the page. Nothing calls a server:
 * answers come from the chat demo's mock data. Placeholder text only.
 */
import { html, nothing, render, type TemplateResult } from 'lit';
import '../../src/pf-sidebar';
import '../../src/pf-tabs';
import '../../src/pf-prompt-container';
import '../../src/pf-canvas';
import '../../src/pf-card';
import '../../src/pf-chip';
import '../../src/pf-button';
import '../../src/pf-token-editor';
import type { PfPromptContainer } from '../../src/pf-prompt-container';
import type { PromptMessage } from '../../src/pf-prompt-message';
import { answerFor, STARTERS, tileTemplate, type MockTile } from './chat-demo';

/** One answer: its question, its tiles so far, and whether more are coming. */
interface Answer {
  id: string;
  question: string;
  tiles: MockTile[];
  loading: boolean;
}

export type AppTab = 'chat' | 'tokens';

export interface AppDemoOptions {
  /** Questions answered at once, as the conversation so far. */
  history?: string[];
  /** The sidebar's tab (default `chat`). */
  tab?: AppTab;
  /** The sidebar starts closed. */
  closed?: boolean;
  /** Milliseconds between streamed tiles (default 700). */
  pace?: number;
}

/** A page this narrow (a phone) has no room beside the chat: the chat replaces the canvas. */
const NARROW = 640;

let next = 0;
const uid = () => `app-${Date.now().toString(36)}-${next++}`;

/** The page before any question: an About page as tiles, from placeholder content. */
function startingTiles(): TemplateResult {
  return html`<pf-card data-span="2" card-title="About" title-size="h3">
      <p style="margin:0">Placeholder summary: who this is, what they do and what they're looking for. On the site it comes from the CMS.</p>
    </pf-card>
    <pf-card card-title="Details" title-size="h3" variant="outline">
      <p style="margin:0">Role · Location · Availability</p>
    </pf-card>
    <pf-card data-span="full" card-title="Skills" title-size="h3" variant="outline">
      <pf-chip-group label="Skills">${['Design systems', 'Web components', 'Accessibility', 'Data visualisation', 'Motion'].map((s) => html`<pf-chip>${s}</pf-chip>`)}</pf-chip-group>
    </pf-card>
    ${(answerFor(STARTERS[0]) as { tiles: MockTile[] }).tiles.filter((t) => t.kind === 'article').map((t) => tileTemplate({ ...t, span: '1' }))}`;
}

/** Renders the mock app into `host` (give it a height). */
export class AppDemo {
  readonly #host: HTMLElement;
  readonly #pace: number;
  #messages: PromptMessage[] = [];
  #answers = new Map<string, Answer>();
  #selected: string | undefined;
  #waiting = false;
  #tab: AppTab;
  #open: boolean;
  /** On a phone: the chat screen is showing instead of the page. */
  #chatScreen = false;
  #timers: ReturnType<typeof setTimeout>[] = [];
  #observer = new ResizeObserver(() => this.update());

  constructor(host: HTMLElement, options: AppDemoOptions = {}) {
    this.#host = host;
    this.#pace = options.pace ?? 700;
    this.#tab = options.tab ?? 'chat';
    this.#open = !options.closed;
    for (const question of options.history ?? []) {
      const result = answerFor(question);
      if ('tiles' in result && result.tiles) this.#ask(question).tiles = result.tiles;
    }
    this.#observer.observe(host);
    this.update();
  }

  dispose(): void {
    this.#observer.disconnect();
    this.#timers.forEach(clearTimeout);
  }

  get #narrow(): boolean {
    return this.#host.clientWidth > 0 && this.#host.clientWidth <= NARROW;
  }

  #later(fn: () => void, ms: number): void {
    this.#timers.push(setTimeout(fn, ms));
  }

  #ask(question: string): Answer {
    this.#messages.push({ id: uid(), role: 'user', content: question });
    const answer: Answer = { id: uid(), question, tiles: [], loading: false };
    this.#messages.push({ id: answer.id, role: 'assistant', content: '' });
    this.#answers.set(answer.id, answer);
    this.#selected = answer.id;
    return answer;
  }

  #answer(question: string): void {
    const result = answerFor(question);
    this.#waiting = true;
    this.update();
    this.#later(() => {
      this.#waiting = false;
      if ('error' in result) {
        this.#messages.push({ id: uid(), role: 'assistant', content: '', error: true, errorMessage: result.error });
      } else if (result.text) {
        this.#messages.push({ id: uid(), role: 'assistant', content: result.text });
      } else {
        const answer: Answer = { id: uid(), question, tiles: [], loading: true };
        this.#messages.push({ id: answer.id, role: 'assistant', content: '' });
        this.#answers.set(answer.id, answer);
        this.#selected = answer.id;
        const queue = [...(result.tiles ?? [])];
        const step = (): void => {
          const tile = queue.shift();
          if (tile) answer.tiles = [...answer.tiles, tile];
          answer.loading = queue.length > 0;
          this.update();
          if (queue.length) this.#later(step, this.#pace);
        };
        this.#later(step, this.#pace / 2);
      }
      this.update();
    }, 600);
  }

  #onSubmit = (event: CustomEvent<{ value: string }>): void => {
    this.#messages = [...(event.currentTarget as PfPromptContainer).messages];
    this.#answer(event.detail.value);
  };

  #onStop = (): void => {
    this.#timers.forEach(clearTimeout);
    this.#timers = [];
    this.#waiting = false;
    for (const answer of this.#answers.values()) {
      if (!answer.loading) continue;
      answer.loading = false;
      this.#messages = this.#messages.map((m) => (m.id === answer.id ? { ...m, content: 'Stopped before the answer was finished.' } : m));
    }
    this.update();
  };

  #onNewThread = (): void => {
    this.#onStop();
    this.#messages = [];
    this.#answers.clear();
    this.#selected = undefined;
    this.update();
  };

  #starter(question: string): void {
    this.#messages.push({ id: uid(), role: 'user', content: question });
    this.#answer(question);
  }

  #select(id: string | undefined): void {
    this.#selected = id;
    this.update();
  }

  #thread(narrow: boolean): TemplateResult {
    return html`<pf-prompt-container style="height:100%" assistant-name="Guide" no-vote .messages=${this.#messages} ?loading=${this.#waiting}
      @pf-submit=${this.#onSubmit} @pf-stop=${this.#onStop} @pf-new-thread=${this.#onNewThread}>
      <div slot="empty" style="display:flex;flex-direction:column;gap:.75rem;align-items:flex-start">
        <p style="margin:0">Ask about the work, or try one of these:</p>
        ${STARTERS.map((q) => html`<pf-button variant="secondary" size="sm" @click=${() => this.#starter(q)}>${q}</pf-button>`)}
      </div>
      ${[...this.#answers.values()].map((a) =>
        narrow
          ? html`<pf-canvas slot=${`message-${a.id}`} heading=${a.question} ?loading=${a.loading}>${a.tiles.map(tileTemplate)}</pf-canvas>`
          : html`<pf-button slot=${`message-${a.id}`} size="sm" variant=${a.id === this.#selected ? 'primary' : 'secondary'}
              aria-pressed=${String(a.id === this.#selected)} @click=${() => this.#select(a.id)}>
              ${a.id === this.#selected ? 'On the canvas' : 'Show on the canvas'}</pf-button>`
      )}
      <p slot="footer" style="font-size:.75rem;margin:0;opacity:.7">Questions aren't saved. Mock answers.</p>
    </pf-prompt-container>`;
  }

  /** The app's page: the selected answer's tiles, or the starting tiles. On a phone, always the starting tiles. */
  #page(narrow: boolean): TemplateResult {
    const answer = !narrow && this.#selected ? this.#answers.get(this.#selected) : undefined;
    return html`<div style="padding:1.5rem;display:flex;flex-direction:column;gap:1rem">
      <header style="display:flex;gap:.75rem;align-items:center;flex-wrap:wrap">
        <h1 style="margin:0;font-size:1.5rem;flex:1">${answer ? answer.question : 'A portfolio'}</h1>
        ${answer ? html`<pf-button size="sm" variant="secondary" @click=${() => this.#select(undefined)}>Back to About</pf-button>` : nothing}
        <pf-button size="sm" variant=${this.#open && this.#tab === 'chat' ? 'primary' : 'secondary'} aria-pressed=${String(this.#open && this.#tab === 'chat')}
          @click=${() => this.#toggle('chat')}>Ask</pf-button>
        <pf-button size="sm" variant="transparent" aria-pressed=${String(this.#open && this.#tab === 'tokens')} @click=${() => this.#toggle('tokens')}>Tokens</pf-button>
      </header>
      ${answer
        ? html`<pf-canvas layout="grid" label=${answer.question} ?loading=${answer.loading}>${answer.tiles.map(tileTemplate)}</pf-canvas>`
        : html`<pf-canvas layout="grid" label="About">${startingTiles()}</pf-canvas>`}
    </div>`;
  }

  /** Opens the sidebar on a tab, or closes it when that tab is already showing. On a phone, Ask opens the chat screen. */
  #toggle(tab: AppTab): void {
    if (this.#narrow && tab === 'chat') {
      this.#chatScreen = true;
      this.update();
      return;
    }
    this.#open = !(this.#open && this.#tab === tab);
    this.#tab = tab;
    this.update();
  }

  /** On a phone: the chat as a screen of its own, with Back to the page. */
  #screen(): TemplateResult {
    return html`<div style="height:100%;display:flex;flex-direction:column;gap:.5rem;padding:.75rem;box-sizing:border-box">
      <header style="display:flex;gap:.5rem;align-items:center">
        <pf-button size="sm" variant="secondary" @click=${() => { this.#chatScreen = false; this.update(); }}>Back</pf-button>
        <h1 style="margin:0;font-size:1.25rem">Ask</h1>
      </header>
      <div style="flex:1;min-height:0">${this.#thread(true)}</div>
    </div>`;
  }

  update(): void {
    const narrow = this.#narrow;
    if (narrow && this.#chatScreen) {
      render(this.#screen(), this.#host);
      return;
    }
    render(
      html`<pf-sidebar side="right" collapsible="offcanvas" mode=${narrow ? 'over' : 'push'} size="sm" resizable min-width="320px" max-width="60vw"
        label="Assistant and tools" ?hide-trigger=${!narrow} flush ?open=${this.#open && !(narrow && this.#tab === 'chat')} style="height:100%"
        @pf-toggle=${(e: CustomEvent<{ open: boolean }>) => { this.#open = e.detail.open; }}>
        <pf-tabs slot="sidebar-content" label="Sidebar" value=${this.#tab} style="display:flex;flex-direction:column;height:100%"
          @pf-change=${(e: CustomEvent<{ value: AppTab }>) => { this.#tab = e.detail.value; }}>
          <pf-tab-panel value="chat" label="Chat" style="height:calc(100% - 3rem);padding:.75rem">${narrow ? nothing : this.#thread(false)}</pf-tab-panel>
          <pf-tab-panel value="tokens" label="Tokens" style="overflow:auto;padding:.75rem"><pf-token-editor storage-key=""></pf-token-editor></pf-tab-panel>
        </pf-tabs>
        <div slot="page-content" style="height:100%;overflow:auto">${this.#page(narrow)}</div>
      </pf-sidebar>`,
      this.#host
    );
  }
}
