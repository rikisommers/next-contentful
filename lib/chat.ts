/**
 * The live chat's state (#172), framework-free: the conversation, each answer's A2UI messages and
 * which answer is on the canvas. The chat in the app's sidebar (`<pf-chat>`) and the canvas page
 * (`/ask`) both read it, so an answer survives moving between pages.
 *
 * Two modes, set by the app (`configure`): `live` asks the agent (`POST /api/a2ui/answer`, behind
 * the `chat` flag), applies each message as it streams in and shows errors in the thread; `mock`
 * (development, flag off) replays saved answers (`lib/a2ui/fixtures.ts`, from the dev-only
 * `/api/chat/fixtures`) one message at a time, the way the stream arrives.
 *
 * Also opens the app's one sidebar on a tab (`openSidebar`, `toggleSidebar`): the chat, or the
 * theme editor in development.
 * @module lib/chat
 */
import type { A2uiMessage, Issue } from './a2ui/surface';
import type { ArticleSummary } from './blocks/types';
import type { ChatFixture } from './a2ui/fixtures';
import { createLineReader } from './a2ui/stream';

/** A visitor's or the assistant's message, as `pf-prompt-container` takes them. */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
  errorMessage?: string;
}

/** One answer: the question, its messages, how many have arrived, and what grounding left out. */
export interface ChatAnswer {
  id: string;
  question: string;
  all: A2uiMessage[];
  applied: number;
  issues: Issue[];
  /** The catalog the answer was built from, and the case studies it may link to (grounding). */
  catalogId: string;
  /** Messages are still arriving from the agent. */
  open?: boolean;
  articles: Record<string, ArticleSummary>;
}

/** `live` asks the agent; `mock` replays saved answers (development). */
export type ChatMode = 'live' | 'mock';

/** What the app tells the chat (from `getGlobalProps`): its mode and, live, the starter questions. */
export interface ChatConfig {
  mode: ChatMode;
  starters: string[];
}

/** What answers are replayed from and grounded against. */
export interface ChatData {
  catalogId: string;
  articles: Record<string, ArticleSummary>;
  fixtures: ChatFixture[];
}

export interface ChatState {
  mode: ChatMode | null;
  /** Suggested first questions: the CMS's, or the saved answers' in the mock-up. */
  starters: string[];
  data: ChatData | null;
  failed: string | null;
  messages: ChatMessage[];
  answers: ChatAnswer[];
  /** The answer on the canvas page. */
  selected: string | null;
  /** A question was sent and nothing has come back yet. */
  waiting: boolean;
}

/** The API's errors, tried in the mock-up by a word in the question. */
export const CHAT_ERRORS: Record<string, string> = {
  limit: 'Too many questions. Try again in a few minutes.',
  busy: 'Busy right now. Try again shortly.',
  declined: "That question can't be answered here.",
};
export const NO_FIXTURE = 'This mock-up only has saved answers for the suggested questions. Turn on the chat flag for real answers.';
/** When the answer API fails without saying why (offline, a crash). */
export const FAILED = 'Something went wrong. Try again later.';
export const STOPPED = 'Stopped before the answer was finished.';

/** The canvas page's path. */
export const CANVAS_PATH = '/ask';

/** Whether an answer has messages still to come. */
export const isStreaming = (a: ChatAnswer) => !!a.open || a.applied < a.all.length;

let next = 0;
const uid = () => `chat-${Date.now().toString(36)}-${next++}`;

/** A chat store. One per page in the browser (`chat`); tests make their own. */
export function createChat({ src = '/api/chat/fixtures', endpoint = '/api/a2ui/answer', pace = 600, delay = 500 } = {}) {
  let state: ChatState = { mode: null, starters: [], data: null, failed: null, messages: [], answers: [], selected: null, waiting: false };
  let request: AbortController | null = null;
  const listeners = new Set<() => void>();
  let timers: ReturnType<typeof setTimeout>[] = [];
  let loading: Promise<void> | null = null;

  const set = (patch: Partial<ChatState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };
  const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
  const patchAnswer = (id: string, patch: Partial<ChatAnswer>) =>
    set({ answers: state.answers.map((a) => (a.id === id ? { ...a, ...patch } : a)) });

  const say = (message: Omit<ChatMessage, 'id' | 'role'>) => set({ messages: [...state.messages, { id: uid(), role: 'assistant', ...message }] });

  function replay(question: string, all: A2uiMessage[], grounding: Pick<ChatAnswer, 'catalogId' | 'articles'>): void {
    const answer: ChatAnswer = { id: uid(), question, all, applied: 0, issues: [], ...grounding };
    set({ messages: [...state.messages, { id: answer.id, role: 'assistant', content: '' }], answers: [...state.answers, answer], selected: answer.id });
    const step = (): void => {
      const current = state.answers.find((a) => a.id === answer.id);
      if (!current) return;
      patchAnswer(answer.id, { applied: current.applied + 1 });
      if (current.applied + 1 < current.all.length) later(step, pace);
    };
    later(step, pace / 2);
  }

  /**
   * Asks the agent and reads its answer as it streams (lines of JSON, `AnswerLine`): the answer
   * opens on `start` (its title is the question), and each block's message is applied as it lands.
   */
  async function live(question: string): Promise<void> {
    request?.abort();
    const controller = (request = new AbortController());
    let answerId: string | null = null;
    let failure: string | null = null;
    const fail = (text: string) => (failure ??= text);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body || !res.headers.get('content-type')?.includes('ndjson')) {
        const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
        fail(typeof body?.error === 'string' ? body.error : FAILED);
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        const lines = createLineReader();
        let done = false;
        while (!done) {
          const chunk = await reader.read();
          done = chunk.done;
          for (const line of lines(chunk.value ? decoder.decode(chunk.value, { stream: true }) : '')) {
            if (line.type === 'start') {
              const answer: ChatAnswer = { id: uid(), question, all: [], applied: 0, issues: [], catalogId: line.catalogId, articles: line.articles, open: true };
              answerId = answer.id;
              set({ waiting: false, messages: [...state.messages, { id: answer.id, role: 'assistant', content: '' }], answers: [...state.answers, answer], selected: answer.id });
            } else if (line.type === 'message' && answerId) {
              const current = state.answers.find((a) => a.id === answerId);
              if (current) patchAnswer(answerId, { all: [...current.all, line.message], applied: current.all.length + 1 });
            } else if (line.type === 'error') fail(line.error);
          }
        }
      }
    } catch {
      if (!controller.signal.aborted) fail(FAILED); // offline, or the stream broke
    }
    if (controller.signal.aborted) return;
    request = null;
    if (answerId) patchAnswer(answerId, { open: false });
    set({ waiting: false });
    if (failure) say({ content: '', error: true, errorMessage: failure });
  }

  return {
    get state(): ChatState {
      return state;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Sets the mode (once; the app calls it on every page). The mock-up loads its saved answers. */
    configure({ mode, starters }: ChatConfig): void {
      if (state.mode === mode) return;
      set({ mode, starters: mode === 'live' ? starters : state.starters });
      if (mode === 'mock') void this.load();
    },
    /** Fetches the saved answers once (the mock-up). */
    load(): Promise<void> {
      loading ??= (async () => {
        try {
          const res = await fetch(src);
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as ChatData;
          set({ data, failed: null, starters: data.fixtures.map((f) => f.question) });
        } catch {
          loading = null;
          set({ failed: "The saved answers couldn't be loaded. Is the development server running?" });
        }
      })();
      return loading;
    },
    /** A question, from the box (already in `messages`, pass `added`) or a starter. */
    ask(question: string, { added = false } = {}): void {
      if (!added) set({ messages: [...state.messages, { id: uid(), role: 'user', content: question }] });
      set({ waiting: true });
      if (state.mode === 'live') void live(question);
      else
        later(() => {
          set({ waiting: false });
          const word = Object.keys(CHAT_ERRORS).find((w) => question.toLowerCase().includes(w));
          const fixture = state.data?.fixtures.find((f) => f.question.toLowerCase() === question.trim().toLowerCase());
          if (word) say({ content: '', error: true, errorMessage: CHAT_ERRORS[word] });
          else if (!fixture || !state.data) say({ content: NO_FIXTURE });
          else replay(question, fixture.messages, { catalogId: state.data.catalogId, articles: state.data.articles });
        }, delay);
    },
    /** Keeps the visitor's own copy of the thread (the box adds their message before `ask`). */
    setMessages(messages: ChatMessage[]): void {
      set({ messages });
    },
    stop(): void {
      timers.forEach(clearTimeout);
      timers = [];
      request?.abort();
      request = null;
      if (state.waiting) say({ content: STOPPED });
      const cut = state.answers.filter(isStreaming).map((a) => a.id);
      set({
        waiting: false,
        answers: state.answers.map((a) => (isStreaming(a) ? { ...a, all: a.all.slice(0, a.applied), open: false } : a)),
        messages: state.messages.map((m) => (cut.includes(m.id) ? { ...m, content: STOPPED } : m)),
      });
    },
    newThread(): void {
      this.stop();
      set({ messages: [], answers: [], selected: null });
    },
    select(id: string | null): void {
      set({ selected: id });
    },
    setIssues(id: string, issues: Issue[]): void {
      const answer = state.answers.find((a) => a.id === id);
      if (answer && answer.issues.join('\n') !== issues.join('\n')) patchAnswer(id, { issues });
    },
  };
}

export type Chat = ReturnType<typeof createChat>;

/** The page's chat. */
export const chat = createChat();

/** The app sidebar's id, and its tabs. */
export const APP_SIDEBAR_ID = 'app-sidebar';
export type SidebarTab = 'chat' | 'theme';

interface SidebarElement extends HTMLElement {
  open: boolean;
}

/** Opens the app's sidebar on a tab. */
export function openSidebar(tab: SidebarTab): void {
  const sidebar = document.getElementById(APP_SIDEBAR_ID) as SidebarElement | null;
  const tabs = sidebar?.querySelector<HTMLElement & { value: string }>('pf-tabs');
  if (tabs) tabs.value = tab;
  if (sidebar) sidebar.open = true;
  window.dispatchEvent(new CustomEvent('pf-sidebar-tab', { detail: { tab, open: true } }));
}

/** Opens the sidebar on a tab, or closes it when that tab is already showing. */
export function toggleSidebar(tab: SidebarTab): void {
  const sidebar = document.getElementById(APP_SIDEBAR_ID) as SidebarElement | null;
  const tabs = sidebar?.querySelector<HTMLElement & { value: string }>('pf-tabs');
  if (sidebar?.open && (!tabs || tabs.value === tab)) {
    sidebar.open = false;
    window.dispatchEvent(new CustomEvent('pf-sidebar-tab', { detail: { tab, open: false } }));
  } else openSidebar(tab);
}
