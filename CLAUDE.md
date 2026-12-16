# Contentful Developer Showcase

Next.js (Pages Router) + Contentful GraphQL, Tailwind v4, Motion, React Three Fiber. Deployed on Vercel.

## Commands

```bash
yarn dev          # dev server (Turbopack)
yarn build        # production build
yarn lint         # ESLint (flat config, eslint-config-next)
yarn typecheck    # tsc --noEmit
yarn size         # first-load JS budget (after yarn build; budgets in scripts/bundle-budget.json)
yarn size:elements # standalone Lit elements, one entry per component (budget per entry)
yarn test         # Vitest unit tests
yarn test:e2e     # Playwright (axe accessibility)
```

To edit Contentful entries: `node --env-file=.env.local scripts/contentful-patch.mjs list <type> | show <id...> | apply <patch.json> [--dry-run] | publish <id...> | unpublish <id...> | archive <id...> | add-field <contentTypeId> <field.json>`. `add-field` only adds a new field and activates the content type. `apply` saves drafts (always dry-run first); run publish, unpublish and archive only when the user asks. To hide a case study, unpublish it: untagged entries are still listed (`lib/case-study-visibility.ts`).

To run a second server beside an existing one: `NEXT_DIST_DIR=.next-build yarn build && NEXT_DIST_DIR=.next-build npx next start -p 3101`.

## Architecture

- `pages/` -- every page fetches its data (including global nav/theme via `lib/contentful/global.ts`) in `getStaticProps` with ISR. Do not add `_app.getInitialProps`.
- `lib/site.ts` -- URL (`NEXT_PUBLIC_SITE_URL`), `absoluteUrl`, OG image URL. No identity here.
- `lib/social-images.ts` -- social formats (LinkedIn, Bluesky, YouTube, Instagram sizes) cropped from a Contentful asset by the Images API (`fit=fill`, named focus areas only; no crop rectangle). Too-small images, videos and SVGs fall back to the `/api/og` text card at the same size. `SEOMeta` takes an asset and uses the 1200x630 crop. The case study's `socialFocus` field (a dropdown of the Images API's focus areas) sets the crop area. Preview every case study's crops at `/social` in development.
- `lib/profile.ts` -- the owner's identity (name, job title, summary, location, skills, profile links, CV) built from the Contentful `settings` entry + footer social links; exposed via `useSite()` (`components/context/siteContext.tsx`).
- `lib/seo-feeds.ts` -- sitemap, robots, RSS (full text), `/llms.txt`, `/llms-full.txt`, `/articles/<slug>.md`, `/resume.json`. Article bodies come from `lib/article-content.ts` (blocks -> a neutral document -> Markdown or HTML). Protected case studies are left out of every feed. `lib/case-study-visibility.ts` decides which case studies are indexed (no blocks, or tagged only for another site = hidden).
- `lib/tags.ts` -- tag slugs and grouping for `/tags` (all topics) and `/tags/<slug>` (case studies with that tag, built from a hero and an articles block). Tag pages, their sitemap entries and the Topics links on articles cover listed, unprotected case studies only, so every link resolves.
- `lib/related.ts` -- related work at the end of an article: the case study's `related` field first (picks that are protected or unlisted are skipped), then case studies sharing the most tags. Shown on listed, unprotected articles.
- Search (⌘K / Ctrl+K, or `/`): `pages/search.json.ts` serves the index (pages, listed unprotected case studies with clipped text, topics; CDN-cached for an hour), built by `lib/search-index.ts` and ranked by `lib/search-match.ts`. `components/search/search-launcher.tsx` sits in the nav and loads `search-palette.tsx` (an ARIA combobox and listbox, portalled to `body`) on demand. On phones the nav's action buttons sit in its bottom row.
- `components/seo/seo-meta.tsx` -- all per-page metadata and JSON-LD (Person, WebSite, ProfilePage, Article). Pages must render one `h1`.
- `AnimatedText` renders plain text on the server and swaps to the animation after hydration, so crawlers read whole words.
- `lib/contentful/` -- `client.ts` (`fetchGraphQL`, `gqlString`), `api.ts`, `queries/`. Always wrap interpolated values in `gqlString()`.
- `lib/blocks/` -- block data independent of the CMS: `types.ts` (one plain type per block, discriminated by `type`) and `from-contentful.ts` (the only code that knows Contentful's block shapes). `PostBody` and the block components take plain block data; pages pass `blocksFromContentful(entry.csblocksCollection)`. A new source (Markdown, AI) only needs its own adapter. `patterns.ts` holds patterns (named block sequences) and page types (scenarios such as portfolio case study, blog post, shop landing, built from patterns); browse them at `/patterns` in development.
- `lib/a2ui/` -- A2UI v1.0 (generative UI): `catalog.ts` is the catalog of blocks an agent may answer with (a JSON Schema, served at `/a2ui/catalog.json`; the root is always a `Page`), `surface.ts` applies agent messages (createSurface, updateComponents, updateDataModel, deleteSurface) to plain state, and `lib/blocks/from-a2ui.ts` turns a surface into blocks for `PostBody`. Answers stay grounded: case-study cards only by known slug, images only from Contentful, embeds and links only https. Preview a sample answer at `/a2ui` in development. `agent.ts` asks Claude (structured output from `answerSchema()`, derived from the catalog; published content from the `/llms-full.txt` builder in a cached system prompt) and wraps the blocks in A2UI messages; `pages/api/a2ui/answer.ts` serves it (POST `{question}`), off unless `A2UI_AGENT_ENABLED=true` (and the catalog flag is on), with per-visitor and daily limits from `limits.ts` (`A2UI_RATE_LIMIT`, `A2UI_DAILY_LIMIT`; in memory, per instance). Needs `ANTHROPIC_API_KEY`; the hard spending cap is the Anthropic account's spend limit. `corpus.ts` loads the published content for both agents. `pitch.ts` is the tailored pitch generator (a job ad in; requirements matched to evidence, gaps marked, blocks in the order of the `pitch` page type): try it at `/a2ui/pitch` in development (`pages/api/a2ui/pitch.ts`, dev only). Nothing is saved yet. `lib/blocks/markdown.ts` converts Markdown to rich text for these answers.
- `elements/` -- Lit web components (`pf-*`) in two parts. `elements/components/` is the component library: `pf-button`, `pf-slider`, `pf-tabs`, `pf-grid-picker`, `pf-joystick`, `pf-dialog` (a native `<dialog>`; React `Dialog` and `SidePanel` in `components/base/dialog/`, ATUI's dialog and side panel), `pf-toast`, `pf-ticker`, `pf-popover` (a native popover with CSS anchor positioning) and `pf-tile` (marks a tile in view for its CSS entrance; tile hover effects are CSS, `components/tile/tile-motion.ts`, no Motion) extend `PfEnhancer`: React server-renders the real markup inside the tag (`components/base/...`), styled by the library's CSS imported in `_app`, and the element, loaded in an effect, only adds behaviour; text, checkbox, select and colour inputs are `pf-field` CSS only. `pf-sidebar` (ATUI's sidebar family as `<pf-sidebar>`, `<pf-sidebar-menu>`, `<pf-sidebar-item>`, `<pf-sidebar-submenu>`, `<pf-sidebar-trigger>`: icon rail or off canvas, push or over, resizable) is self-contained (`PfComponent`): shadow DOM with ATUI's slots, used as plain tags with no React wrapper; the dev theme editor is one, wrapping the site in `_app` via `components/navigation/theme-editor-sidebar.tsx`. `pf-resizable` (ATUI's resizable group as `<pf-resizable>`, `<pf-resizable-panel>`, `<pf-resizable-handle>`: drag handles, keys, collapsing, sizes in localStorage; the size math is `elements/components/resize-controller.ts`) is self-contained too, used as plain tags. The library imports only `lit` and its own files (ESLint `no-restricted-imports` enforces it), so it can become a package: theme settings come from CSS variables, sounds from the player the app registers in `_app` (`setSoundPlayer`, with `lib/audio`), and the motion tokens live in it (`elements/components/motion.ts`). Its contract per component (markup, attributes, events, CSS variables) is `elements/components/README.md`; JSX types for the tags are the app's (`types/pf-elements.d.ts`). `elements/site/` holds the site's block elements: `<pf-page>` and the A2UI catalog blocks, Lit templates styled by `site/styles.ts` (installed once), rendered through the same grounding adapter as the site (`lib/blocks/from-a2ui.ts`), e.g. in an MCP view; they may import the app. Client-only. Conventions in `elements/README.md` (ATUI's are the guide); preview at `/elements` in development; `yarn size:elements` builds the standalone modules, one entry per component with shared chunks (Lit's reactive base for every element, its template renderer only for self-contained ones), and checks each entry's load cost: 8 KB gzip for an enhancer, 20 KB for a self-contained component, 30 KB for `pf-page`; `elements/index.ts` builds as `pf-elements.js` (everything, not budgeted). Enhancers import `ReactiveElement` from `@lit/reactive-element` (not the `lit` index) so they don't pull in the renderer.
- `utils/themes/` -- theme definitions. `config/default-theme.ts` holds `DEFAULT_THEME` and `resolveTheme()`; every theme key must have a default there or in `utils/themes/config/defaults.ts`. `utils/styleUtils.ts` turns a theme into CSS variables (`getThemeCssVars`), used for SSR and in the browser.
- `lib/tokens/` -- design tokens for other projects, framework-free. `motion.ts` re-exports the named easings and durations from the component library (`elements/components/motion.ts`); animate with `easing.outExpo` etc. instead of literal cubic-bezier arrays (CSS gets `--ease-*` and `--duration-*` from the theme vars). `index.ts` picks the theme's visual variables (colours, fonts, type scale) and writes them as CSS or W3C Design Tokens JSON, served at `/tokens.css` and `/tokens.json` from the Contentful theme (CORS open, CDN-cached).
- `lib/flags.ts` -- feature flags: one switch per major feature (search, tags, related work, RSS, AI-readable files, JSON Resume, social images, tokens, A2UI catalog and agent, pitch pages, MCP, 3D, transitions, audio, cursor, Speed Insights). Check with `isEnabled('name')`; routes use `notFoundUnless('name')` before fetching anything. Off means the routes 404 and the links and buttons aren't rendered. `NEXT_PUBLIC_…` flags are fixed at build time (redeploy to change); server flags must be read only in server code and passed to pages as props. A new major feature gets a flag here and a row in the plan artifact's flags page.
- `components/context/themeContext.tsx` -- renders on the server with the CMS theme; do not return `null` before mount.

## Rules

- `pf-*` components follow ATUI's principles: the Lit element owns its markup (handles, toggles, chevrons) and all dynamic behaviour and state (`PfComponent`: shadow DOM, styles inside, the page's content in named slots, so React never has its children moved); pages use the tags directly. No new React wrappers in `components/base/` that render a component's markup or hold its logic; existing ones are being converted, one component at a time (`pf-sidebar` and `pf-resizable` are done).

- Names, identity and primary content come from Contentful, never hard-coded. Code may only hold neutral fallbacks.

- Theme editor and its API routes are development only (`NODE_ENV === 'development'`). New routes that use `CONTENTFUL_MANAGEMENT_TOKEN` must be wrapped in `devOnly()` (`lib/dev-only.ts`).
- Leva is dev-only: import `useControls` from `utils/dev-controls`, never from `leva`.
- No `console.log`. Hooks must not be called after an early return.
- New modules are TypeScript; JavaScript files are migrated when touched. Types for React 19.
- Tests live in `tests/unit` (Vitest) and `tests/e2e` (Playwright).

## Plan and progress

Code work is tracked as GitHub issues labelled `roadmap` (with `elements`, `platform`, `experiment`, `bug` or `enhancement`): start a session with `gh issue list --label roadmap`, pick up new ones as they're added, reference the issue in the PR (`Closes #n`), and tick its checklist as parts land. The repo is public: write issues without personal or employer details, and don't name the reference design system the components follow. New items use the "Roadmap item" template (`.github/ISSUE_TEMPLATE/roadmap.yml`).

Content and private tasks (case studies, profile copy, Contentful settings), the modernisation plan and phase status stay in a private claude.ai artifact: https://claude.ai/artifact/CPSnUfKNg93PBGeZer8f6R. Read it with the Artifact tool; read and update tasks with `ArtifactData` (collection `tasks`, fields `title`, `note`, `group`, `status` = todo | doing | done, `order`). Check its open tasks at the start of a session too.

## Known follow-ups

- Lint must stay at 0 warnings: `yarn lint` (and CI) fails on any warning. React Compiler rules are set to `warn`, so they fail CI too.
- Some CMS content is placeholder text (home hero, footer).
- Playwright e2e needs `npx playwright install` for the current Playwright version.
