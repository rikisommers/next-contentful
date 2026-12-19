/**
 * The live chat's state (#172), framework-free: the conversation, each answer's A2UI messages and
 * which answer is on the canvas. The chat in the app's sidebar (`<pf-chat>`) and the canvas page
 * (`/ask`) both read it, so an answer survives moving between pages. Step 2a replays saved
 * answers (`lib/a2ui/fixtures.ts`, from the dev-only `/api/chat/fixtures`) one message at a time,
 * the way a stream would arrive; nothing calls the agent yet.
 *
 * Also opens the app's one sidebar on a tab (`openSidebar`, `toggleSidebar`): the chat, or the
 * theme editor in development.
 * @module lib/chat
 */
import type { A2uiMessage, Issue } from './a2ui/surface';
import type { ArticleSummary } from './blocks/types';
import type { ChatFixture } from './a2ui/fixtures';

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
}

/** What answers are replayed from and grounded against. */
export interface ChatData {
  catalogId: string;
  articles: Record<string, ArticleSummary>;
  fixtures: ChatFixture[];
}

export interface ChatState {
  data: ChatData | null;
  failed: string | null;
  messages: ChatMessage[];
  answers: ChatAnswer[];
  /** The answer on the canvas page. */
  selected: string | null;
  /** A question was sent and nothing has come back yet. */
  waiting: boolean;
}

/** The errors the real chat shows, tried by a word in the question (the API sends them in step 2b). */
export const CHAT_ERRORS: Record<string, string> = {
  limit: 'Too many questions. Try again in a few minutes.',
  busy: 'Busy right now. Try again shortly.',
  declined: "That question can't be answered here.",
};
export const NO_FIXTURE = 'This mock-up only has saved answers for the suggested questions. Real answers come when the chat is connected to the agent.';
export const STOPPED = 'Stopped before the answer was finished.';

/** The canvas page's path. */
export const CANVAS_PATH = '/ask';

/** Whether an answer has messages still to come. */
export const isStreaming = (a: ChatAnswer) => a.applied < a.all.length;

let next = 0;
const uid = () => `chat-${Date.now().toString(36)}-${next++}`;

/** A chat store. One per page in the browser (`chat`); tests make their own. */
export function createChat({ src = '/api/chat/fixtures', pace = 600, delay = 500 } = {}) {
  let state: ChatState = { data: null, failed: null, messages: [], answers: [], selected: null, waiting: false };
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

  function replay(question: string, all: A2uiMessage[]): void {
    const answer: ChatAnswer = { id: uid(), question, all, applied: 0, issues: [] };
    set({ messages: [...state.messages, { id: answer.id, role: 'assistant', content: '' }], answers: [...state.answers, answer], selected: answer.id });
    const step = (): void => {
      const current = state.answers.find((a) => a.id === answer.id);
      if (!current) return;
      patchAnswer(answer.id, { applied: current.applied + 1 });
      if (current.applied + 1 < current.all.length) later(step, pace);
    };
    later(step, pace / 2);
  }

  return {
    get state(): ChatState {
      return state;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Fetches the saved answers once. */
    load(): Promise<void> {
      loading ??= (async () => {
        try {
          const res = await fetch(src);
          if (!res.ok) throw new Error(String(res.status));
          set({ data: (await res.json()) as ChatData, failed: null });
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
      later(() => {
        set({ waiting: false });
        const word = Object.keys(CHAT_ERRORS).find((w) => question.toLowerCase().includes(w));
        const fixture = state.data?.fixtures.find((f) => f.question.toLowerCase() === question.trim().toLowerCase());
        if (word) set({ messages: [...state.messages, { id: uid(), role: 'assistant', content: '', error: true, errorMessage: CHAT_ERRORS[word] }] });
        else if (!fixture) set({ messages: [...state.messages, { id: uid(), role: 'assistant', content: NO_FIXTURE }] });
        else replay(question, fixture.messages);
      }, delay);
    },
    /** Keeps the visitor's own copy of the thread (the box adds their message before `ask`). */
    setMessages(messages: ChatMessage[]): void {
      set({ messages });
    },
    stop(): void {
      timers.forEach(clearTimeout);
      timers = [];
      const cut = state.answers.filter(isStreaming).map((a) => a.id);
      set({
        waiting: false,
        answers: state.answers.map((a) => (isStreaming(a) ? { ...a, all: a.all.slice(0, a.applied) } : a)),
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
