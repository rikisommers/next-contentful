/**
 * Feature flags: one switch per major feature, so any of them can be turned off without a code
 * change. Tracked in the plan artifact (Features and their flags).
 *
 * Values: "true", "1", "on", "yes" turn a flag on; "false", "0", "off", "no" turn it off; unset or
 * anything else uses the default.
 *
 * Browser flags (`NEXT_PUBLIC_…`) are inlined into the JavaScript at build time, so changing one
 * needs a redeploy. Next only inlines a variable written out in full, which is why each reader
 * below names its variable. Server flags are read when a page is built or a request is handled:
 * API routes and feeds change on the next request, static pages at their next revalidation.
 * Read server flags only in server code (getStaticProps, getServerSideProps, API routes, lib
 * builders); in the browser they are undefined and fall back to their default.
 *
 * When a feature is off its routes return 404 and its links and buttons are not rendered.
 * @module lib/flags
 */

export interface FlagDefinition {
  /** The environment variable. */
  env: string;
  default: boolean;
  scope: 'server' | 'browser';
  read: () => string | undefined;
}

export const FLAGS = {
  // Discovery and reading
  /** Search palette (⌘K / Ctrl+K, "/"), the nav button and /search.json. */
  search: {
    env: 'NEXT_PUBLIC_FEATURE_SEARCH',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_SEARCH,
  },
  /** /tags and /tags/<slug>, Topics links on articles, their sitemap entries and search results. */
  tags: {
    env: 'FEATURE_TAGS',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_TAGS,
  },
  /** Related work at the end of articles. */
  related: {
    env: 'FEATURE_RELATED',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_RELATED,
  },
  // Content for machines
  /** /feed.xml. */
  rss: {
    env: 'FEATURE_RSS',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_RSS,
  },
  /** /llms.txt, /llms-full.txt and /articles/<slug>.md. */
  llmsFiles: {
    env: 'FEATURE_LLMS_FILES',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_LLMS_FILES,
  },
  /** /resume.json. */
  resumeJson: {
    env: 'FEATURE_RESUME_JSON',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_RESUME_JSON,
  },
  /** Image crops for share cards; off uses the generated text card. */
  socialImages: {
    env: 'NEXT_PUBLIC_FEATURE_SOCIAL_IMAGES',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_SOCIAL_IMAGES,
  },
  /** /tokens.css and /tokens.json. */
  tokens: {
    env: 'FEATURE_TOKENS',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_TOKENS,
  },
  // AI and generative UI
  /** /a2ui/catalog.json. The agent needs it too. */
  a2uiCatalog: {
    env: 'FEATURE_A2UI_CATALOG',
    default: true,
    scope: 'server',
    read: () => process.env.FEATURE_A2UI_CATALOG,
  },
  /** /api/a2ui/answer (paid AI calls). Also needs the catalog flag. */
  a2uiAgent: {
    env: 'A2UI_AGENT_ENABLED',
    default: false,
    scope: 'server',
    read: () => process.env.A2UI_AGENT_ENABLED,
  },
  /** The live chat (#172): the app sidebar's Chat tab, the nav's Ask button and /ask, answered by the agent. Also needs the agent flag. */
  chat: {
    env: 'FEATURE_CHAT',
    default: false,
    scope: 'server',
    read: () => process.env.FEATURE_CHAT,
  },
  /** Saved pitch pages at /pitch/<slug> (planned). The generator is development only either way. */
  pitchPages: {
    env: 'FEATURE_PITCH_PAGES',
    default: false,
    scope: 'server',
    read: () => process.env.FEATURE_PITCH_PAGES,
  },
  /** The public, read-only MCP server at /mcp (planned). */
  mcp: {
    env: 'FEATURE_MCP',
    default: false,
    scope: 'server',
    read: () => process.env.FEATURE_MCP,
  },
  // Look and feel
  /** WebGL hero backgrounds; off uses the static CSS gradient. */
  threeD: {
    env: 'NEXT_PUBLIC_FEATURE_3D',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_3D,
  },
  /** Page transitions and the scroll clip-path reveal. */
  transitions: {
    env: 'NEXT_PUBLIC_FEATURE_TRANSITIONS',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_TRANSITIONS,
  },
  /**
   * On extra-large screens, a case study opened from a grid on a landing page shows in a pane
   * beside the grid (the URL is still /articles/<slug>). Off by default while it's explored.
   */
  splitView: {
    env: 'NEXT_PUBLIC_FEATURE_SPLIT_VIEW',
    default: false,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_SPLIT_VIEW,
  },
  /** Hover and click sounds (the theme can still turn them off). */
  audio: {
    env: 'NEXT_PUBLIC_FEATURE_AUDIO',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_AUDIO,
  },
  /** The theme's custom cursor. */
  cursor: {
    env: 'NEXT_PUBLIC_FEATURE_CURSOR',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_CURSOR,
  },
  /** Vercel Speed Insights reporting. */
  speedInsights: {
    env: 'NEXT_PUBLIC_FEATURE_SPEED_INSIGHTS',
    default: true,
    scope: 'browser',
    read: () => process.env.NEXT_PUBLIC_FEATURE_SPEED_INSIGHTS,
  },
} satisfies Record<string, FlagDefinition>;

export type FlagName = keyof typeof FLAGS;

const ON = new Set(['true', '1', 'on', 'yes']);
const OFF = new Set(['false', '0', 'off', 'no']);

/** A raw value as a flag: on, off, or the default when unset or unrecognised. */
export function parseFlag(value: string | undefined, fallback: boolean): boolean {
  const v = value?.trim().toLowerCase();
  if (v && ON.has(v)) return true;
  if (v && OFF.has(v)) return false;
  return fallback;
}

/** Whether a feature is on. */
export function isEnabled(name: FlagName): boolean {
  const def = FLAGS[name];
  const on = parseFlag(def.read(), def.default);
  // The agent answers with catalog blocks, so it can't run without the catalog.
  if (name === 'a2uiAgent') return on && isEnabled('a2uiCatalog');
  // The chat asks the agent: without it there's nothing to answer with.
  if (name === 'chat') return on && isEnabled('a2uiAgent');
  return on;
}

/** For getServerSideProps / getStaticProps: `notFound` when the feature is off. */
export const notFoundUnless = (name: FlagName): { notFound: true } | null => (isEnabled(name) ? null : { notFound: true });
