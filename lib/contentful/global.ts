import { getLoading, getThemes } from './api';
import { isEnabled } from '../flags';
import type { ChatConfig } from '../chat';

/** Starter questions when the settings entry has none: neutral, about any portfolio. */
export const FALLBACK_STARTERS = ['What kind of work is here?', 'Show me a recent project', 'Which skills come up most?'];
const MAX_STARTERS = 6;

/**
 * The chat's mode: live when the `chat` flag is on (with the starter questions from the settings
 * entry's `chatStarters`), the mock-up in development, else none.
 */
export function chatConfig(settings: { chatStarters?: unknown } | null | undefined): ChatConfig | null {
  if (isEnabled('chat')) {
    const list = Array.isArray(settings?.chatStarters) ? settings.chatStarters : [];
    const starters = list.filter((q): q is string => typeof q === 'string' && q.trim().length > 0).map((q) => q.trim()).slice(0, MAX_STARTERS);
    return { mode: 'live', starters: starters.length ? starters : FALLBACK_STARTERS };
  }
  return process.env.NODE_ENV === 'development' ? { mode: 'mock', starters: [] } : null;
}

/**
 * Data every page needs (navigation, logo, theme, site title).
 * Fetched in each page's getStaticProps so pages stay statically generated,
 * instead of in `_app.getInitialProps`, which opts the whole site out of
 * static optimisation and re-runs in the browser on client navigations.
 *
 * Custom themes are only used by the development-only theme editor, so they
 * are not fetched in production builds.
 */
export async function getGlobalProps() {
  const [globalData, customThemes] = await Promise.all([
    getLoading(),
    process.env.NODE_ENV === 'development' ? getThemes() : Promise.resolve([]),
  ]);

  return {
    globalData: globalData ?? null,
    customThemes: customThemes ?? [],
    chat: chatConfig(globalData),
  };
}

/** ISR window (seconds). Content is also refreshed on demand via /api/revalidate. */
export const REVALIDATE_SECONDS = 300;
