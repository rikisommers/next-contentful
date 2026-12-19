/**
 * A mock chat for the demos (Storybook and the example app): a side panel with the conversation, and
 * answers drawn as `pf-card`s laid out by a `pf-canvas`, either inside each answer (chat view) or beside the thread
 * (canvas view). Nothing calls a server: answers come from the mock data below, streamed tile by
 * tile on timers. Placeholder text only, so the library stays free of any site's content.
 */
import { html, nothing, render, type TemplateResult } from 'lit';
import '../../src/pf-prompt-container';
import '../../src/pf-canvas';
import '../../src/pf-card';
import '../../src/pf-dialog';
import '../../src/pf-resizable';
import '../../src/pf-button';
import type { PfPromptContainer } from '../../src/pf-prompt-container';
import type { PromptMessage } from '../../src/pf-prompt-message';

/** One tile of a mock answer. */
export interface MockTile {
  kind: 'article' | 'section';
  heading: string;
  meta?: string;
  text: string;
  points?: string[];
  span?: '1' | '2' | 'full';
}

/** A mock answer: tiles on a canvas, or a line of text (an off-topic question). */
export interface MockAnswer {
  tiles?: MockTile[];
  text?: string;
}

const article = (n: number, heading: string, meta: string, span?: MockTile['span']): MockTile => ({
  kind: 'article',
  heading,
  meta,
  text: `Placeholder summary ${n}: the problem, what was built and what changed, in two sentences. The real text comes from the site's content.`,
  span,
});

const section = (heading: string, points: string[], span?: MockTile['span']): MockTile => ({
  kind: 'section',
  heading,
  text: 'A short section drawn from an article: the part of it that answers the question.',
  points,
  span,
});

/** Starter questions for the empty panel. On the site they come from the CMS. */
export const STARTERS = ['Show me design systems work', 'What has been built for data-heavy products?', 'Summarise a recent project'];

/** The mock answers, by question. */
export const ANSWERS: Record<string, MockAnswer> = {
  'Show me design systems work': {
    tiles: [
      article(1, 'Component library', '2026 · Design systems', '2'),
      article(2, 'Design tokens', '2025 · Theming'),
      article(3, 'Documentation site', '2024 · Content'),
      section('What these have in common', ['One source for components', 'Themes from tokens', 'Docs beside the code'], 'full'),
    ],
  },
  'What has been built for data-heavy products?': {
    tiles: [
      article(4, 'Monitoring dashboard', '2025 · Data visualisation', '2'),
      article(5, 'Data tables', '2024 · Components'),
      section('Approach', ['Tables first, charts second', 'Filters that read as sentences']),
      article(6, 'Alert triage', '2023 · Workflow'),
      section('Results', ['Faster triage', 'Fewer support requests'], '2'),
    ],
  },
  'Summarise a recent project': {
    tiles: [article(7, 'Component library', '2026 · Design systems')],
  },
};

/** Questions the mock can't answer with tiles: an off-topic one gets a line of text. */
const OFF_TOPIC: MockAnswer = {
  text: "I can answer questions about the work shown on this site: projects, skills and experience. Try one of the suggested questions.",
};

/** Errors the real chat shows, by a word in the question. */
export const ERRORS: Record<string, string> = {
  limit: 'Too many questions. Try again in a few minutes.',
  busy: 'Busy right now. Try again shortly.',
  declined: "That question can't be answered here.",
};

/** The mock answer for a question: a known one, an error word, or the off-topic reply. */
export function answerFor(question: string): MockAnswer | { error: string } {
  const known = ANSWERS[question];
  if (known) return known;
  const word = Object.keys(ERRORS).find((w) => question.toLowerCase().includes(w));
  if (word) return { error: ERRORS[word] };
  if (/design|system|data|project|work|component/i.test(question)) return ANSWERS[STARTERS[0]];
  return OFF_TOPIC;
}

/**
 * A mock tile, drawn with the library's own components: an article is a `pf-card` linking to its
 * case study, a section a `pf-card` with a list. The canvas only lays them out (`data-span`).
 */
export function tileTemplate(tile: MockTile): TemplateResult {
  const span = tile.span && tile.span !== '1' ? tile.span : nothing;
  // The demo has no case studies to open: the link stays on the page.
  const stay = (e: Event) => e.preventDefault();
  return tile.kind === 'article'
    ? html`<pf-card data-span=${span} card-title=${tile.heading} subtitle=${tile.meta ?? nothing} title-size="h3" href="#" @click=${stay}
        style=${tile.span === '2' ? '--pf-card-media-ratio: 32 / 9' : nothing}>
        <div slot="media" style="height:100%;background:linear-gradient(135deg,color-mix(in srgb,currentColor 14%,transparent),color-mix(in srgb,currentColor 4%,transparent))" role="img" aria-label="Placeholder image"></div>
        <p style="margin:0">${tile.text}</p>
      </pf-card>`
    : html`<pf-card data-span=${span} card-title=${tile.heading} title-size="h3" variant="outline">
        <p style="margin:0">${tile.text}</p>
        ${tile.points ? html`<ul style="margin:.5rem 0 0;padding-inline-start:1.25rem">${tile.points.map((p) => html`<li>${p}</li>`)}</ul>` : nothing}
      </pf-card>`;
}

/** One answer in the conversation: its question, its tiles so far, and whether more are coming. */
interface Answer {
  id: string;
  question: string;
  tiles: MockTile[];
  loading: boolean;
}

export type ChatView = 'chat' | 'canvas';

export interface ChatDemoOptions {
  /** The conversation to start with: questions answered at once (no streaming). */
  history?: string[];
  /** A question asked with its answer left half done, as if Stop was pressed. */
  stopped?: string;
  /** A question answered with an error, by its error word (`limit`, `busy`, `declined`). */
  error?: keyof typeof ERRORS;
  /** The off-topic text answer, streamed in. */
  offTopic?: boolean;
  view?: ChatView;
  /** Milliseconds between streamed tiles (default 700). */
  pace?: number;
}

let next = 0;
const id = () => `demo-${Date.now().toString(36)}-${next++}`;

/**
 * Renders the mock chat into `host`: a resizable side panel, contained in `host` (give it a height
 * and `position: relative`), in the chat view or the canvas view.
 */
export class ChatDemo {
  readonly #host: HTMLElement;
  readonly #pace: number;
  #messages: PromptMessage[] = [];
  #answers = new Map<string, Answer>();
  #view: ChatView;
  #selected: string | undefined;
  #loading = false;
  #timers: ReturnType<typeof setTimeout>[] = [];
  #width: number | undefined;
  /** Redraws when the host's width changes: the canvas view is offered only where it fits. */
  #observer = new ResizeObserver(() => this.update());

  constructor(host: HTMLElement, options: ChatDemoOptions = {}) {
    this.#host = host;
    this.#observer.observe(host);
    this.#pace = options.pace ?? 700;
    this.#view = options.view ?? 'chat';
    for (const question of options.history ?? []) this.#answerAtOnce(question);
    if (options.stopped) {
      const a = this.#ask(options.stopped);
      const tiles = (answerFor(options.stopped) as MockAnswer).tiles ?? [];
      a.tiles = tiles.slice(0, 2);
      this.#setContent(a.id, 'Stopped before the answer was finished.');
    }
    if (options.error) {
      this.#messages.push({ id: id(), role: 'user', content: `A question that hits "${options.error}"` });
      this.#messages.push({ id: id(), role: 'assistant', content: '', error: true, errorMessage: ERRORS[options.error] });
    }
    if (options.offTopic) this.#messages.push({ id: id(), role: 'user', content: 'What is the weather like?' }, { id: id(), role: 'assistant', content: OFF_TOPIC.text! });
    this.update();
  }

  /** Stops the timers, as when the demo is removed. */
  dispose(): void {
    this.#observer.disconnect();
    this.#timers.forEach(clearTimeout);
  }

  get #chat(): PfPromptContainer | null {
    return this.#host.querySelector('pf-prompt-container');
  }

  #ask(question: string): Answer {
    this.#messages.push({ id: id(), role: 'user', content: question });
    const answer: Answer = { id: id(), question, tiles: [], loading: false };
    this.#messages.push({ id: answer.id, role: 'assistant', content: '' });
    this.#answers.set(answer.id, answer);
    this.#selected = answer.id;
    return answer;
  }

  #answerAtOnce(question: string): void {
    const result = answerFor(question);
    if ('error' in result || !result.tiles) return;
    this.#ask(question).tiles = result.tiles;
  }

  #setContent(messageId: string, content: string): void {
    this.#messages = this.#messages.map((m) => (m.id === messageId ? { ...m, content } : m));
  }

  /** A question sent from the box or a starter: answered by streaming, as a server would. */
  #onQuestion = (question: string): void => {
    const result = answerFor(question);
    this.#loading = true;
    this.update();
    this.#later(() => {
      this.#loading = false;
      if ('error' in result) {
        this.#messages.push({ id: id(), role: 'assistant', content: '', error: true, errorMessage: result.error });
        this.update();
      } else if (result.text) {
        this.#streamText(result.text);
      } else {
        this.#streamTiles(question, result.tiles ?? []);
      }
    }, 600);
  };

  #streamText(text: string): void {
    const messageId = id();
    this.#messages.push({ id: messageId, role: 'assistant', content: '' });
    this.update();
    const words = text.match(/\s*\S+/g) ?? [];
    const step = (): void => {
      const chunk = words.splice(0, 3).join('');
      if (!chunk) return;
      void this.#chat?.appendToLastMessage(chunk).then(() => {
        this.#setContent(messageId, this.#chat?.messages.at(-1)?.content ?? '');
        this.#later(step, 120);
      });
    };
    step();
  }

  #streamTiles(question: string, tiles: MockTile[]): void {
    const messageId = id();
    const answer: Answer = { id: messageId, question, tiles: [], loading: true };
    this.#messages.push({ id: messageId, role: 'assistant', content: '' });
    this.#answers.set(messageId, answer);
    this.#selected = messageId;
    this.update();
    const queue = [...tiles];
    const step = (): void => {
      const tile = queue.shift();
      if (tile) answer.tiles = [...answer.tiles, tile];
      answer.loading = queue.length > 0;
      this.update();
      if (queue.length) this.#later(step, this.#pace);
    };
    this.#later(step, this.#pace / 2);
  }

  #later(fn: () => void, ms: number): void {
    this.#timers.push(setTimeout(fn, ms));
  }

  #onSubmit = (event: CustomEvent<{ value: string }>): void => {
    // The container added the user's message; keep the demo's copy in step.
    this.#messages = [...(event.currentTarget as PfPromptContainer).messages];
    this.#onQuestion(event.detail.value);
  };

  #onStop = (): void => {
    this.#timers.forEach(clearTimeout);
    this.#timers = [];
    this.#loading = false;
    for (const answer of this.#answers.values()) {
      if (!answer.loading) continue;
      answer.loading = false;
      this.#setContent(answer.id, 'Stopped before the answer was finished.');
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
    this.#messages.push({ id: id(), role: 'user', content: question });
    this.#onQuestion(question);
  }

  setView(view: ChatView): void {
    this.#view = view;
    // The canvas view needs room: widen the panel (it clamps to its container); the chat view narrows it back.
    this.#width = view === 'canvas' ? 1040 : 420;
    this.update();
  }

  #canvas(answer: Answer, layout: 'column' | 'grid'): TemplateResult {
    return html`<pf-canvas heading=${answer.question} layout=${layout} ?loading=${answer.loading}>
      ${answer.tiles.map(tileTemplate)}
    </pf-canvas>`;
  }

  #thread(): TemplateResult {
    const canvasView = this.#view === 'canvas' && this.#roomy;
    return html`<pf-prompt-container style="flex:1;min-height:0" assistant-name="Guide" no-vote .messages=${this.#messages} ?loading=${this.#loading}
      @pf-submit=${this.#onSubmit} @pf-stop=${this.#onStop} @pf-new-thread=${this.#onNewThread}
      @pf-retry=${() => this.#onQuestion(this.#messages.filter((m) => m.role === 'user').at(-1)?.content ?? '')}>
      <div slot="empty" style="display:flex;flex-direction:column;gap:.75rem;align-items:flex-start">
        <p style="margin:0">Ask about the work, or try one of these:</p>
        ${STARTERS.map((q) => html`<pf-button variant="secondary" size="sm" @click=${() => this.#starter(q)}>${q}</pf-button>`)}
      </div>
      ${[...this.#answers.values()].map((a) =>
        canvasView
          ? html`<pf-button slot=${`message-${a.id}`} size="sm" variant=${a.id === this.#selected ? 'primary' : 'secondary'}
              aria-pressed=${String(a.id === this.#selected)} @click=${() => { this.#selected = a.id; this.update(); }}>
              ${a.id === this.#selected ? 'On the canvas' : 'Show on the canvas'}</pf-button>`
          : html`<div slot=${`message-${a.id}`}>${this.#canvas(a, 'column')}</div>`
      )}
      <p slot="footer" style="font-size:.75rem;margin:0;opacity:.7">Questions aren't saved. Mock answers.</p>
    </pf-prompt-container>`;
  }

  /** The canvas view needs two columns' room; below it (a phone) the chat view is the only one. */
  get #roomy(): boolean {
    return this.#host.clientWidth === 0 || this.#host.clientWidth >= 720;
  }

  update(): void {
    const canvasView = this.#view === 'canvas' && this.#roomy;
    const selected = this.#selected ? this.#answers.get(this.#selected) : undefined;
    const toggle = this.#roomy
      ? html`<pf-button slot="actions" size="sm" variant="transparent" aria-pressed=${String(canvasView)}
          @click=${() => this.setView(canvasView ? 'chat' : 'canvas')}>${canvasView ? 'Chat view' : 'Canvas view'}</pf-button>`
      : nothing;
    render(
      html`<pf-side-panel open contained resizable persistent hide-close heading="Ask" .width=${this.#width ?? (canvasView ? 1040 : 420)}
        @pf-resize=${(e: CustomEvent<{ width: number }>) => (this.#width = e.detail.width)}>
        ${toggle}
        ${canvasView
          ? html`<pf-resizable direction="horizontal" style="flex:1;min-height:0">
              <pf-resizable-panel id="demo-thread" default-size="38" min-size="25">${this.#thread()}</pf-resizable-panel>
              <pf-resizable-handle label="Resize the conversation"></pf-resizable-handle>
              <pf-resizable-panel id="demo-canvas" min-size="35" style="overflow:auto;padding-inline-start:1rem">
                ${selected ? this.#canvas(selected, 'grid') : html`<p>Answers show here.</p>`}
              </pf-resizable-panel>
            </pf-resizable>`
          : this.#thread()}
      </pf-side-panel>`,
      this.#host
    );
  }
}
