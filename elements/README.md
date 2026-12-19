# Lit elements (`pf-*`)

Web components in two parts: the component library is its own workspace package, `pf-elements` (`packages/elements`); this folder holds the site's block elements.

| Folder | What | May import |
|---|---|---|
| `packages/elements` (`pf-elements`) | **The component library.** Self-contained elements (`pf-button`, `pf-slider`, `pf-tabs`, `pf-grid-picker`, `pf-joystick`, `pf-dialog`, `pf-toaster`, `pf-ticker`, `pf-popover`, `pf-tile`, `pf-message`, `pf-tooltip`, `pf-relative-time`, `pf-section-nav`, `pf-sidebar`, `pf-resizable`), their CSS, helpers and the motion tokens. Contract (markup, attributes, events, CSS variables): [`packages/elements/README.md`](../packages/elements/README.md). | `lit` and its own files only (ESLint `no-restricted-imports`) |
| `site/` | **The site's block elements.** `pf-page` and the A2UI catalog blocks (`pf-hero`, `pf-article`...), rendered with Lit templates from the site's plain block data and grounding. | The library, and the app's `lib/` |

The app depends on the library, never the other way round. What the library needs from the app it is handed: theme settings as CSS variables, and sounds through `setSoundPlayer()` (registered in `pages/_app.tsx` with `lib/audio`). The JSX types for the tags are the app's (`types/pf-elements.d.ts`). The motion tokens live in the library (`pf-elements/motion`); `lib/tokens/motion.ts` re-exports them for the app.

`yarn size:elements` builds the standalone modules: one entry per component (`pf-button.js`, `pf-sidebar.js`, … and `pf-page.js`), sharing chunks for Lit and the helpers, so a page loads only the elements it uses. Enhancers need only Lit's reactive base (`@lit/reactive-element`); self-contained components also load its template renderer, once, shared. `index.ts` exports both parts and builds as `pf-elements.js`, everything in one, for pages that want a single file.

## Use

```html
<script type="module" src="/pf-page.js"></script> <!-- or /pf-elements.js for everything -->
<pf-page catalog-id="https://example.com/a2ui/catalog.json" base="https://example.com"></pf-page>
<script type="module">
  const page = document.querySelector('pf-page');
  page.articles = { 'design-systems': { slug: 'design-systems', title: 'Design Systems' } };
  page.messages = [/* A2UI v1.0 messages */];
  page.addEventListener('pf-issues', (e) => console.warn(e.detail));
</script>
```

`<pf-page>` applies the messages and turns the surface into blocks through `lib/blocks/from-a2ui.ts`, the same grounding the site uses: case-study cards only for slugs in `articles`, images only from Contentful, links and embeds only over https. Anything left out is reported in a `pf-issues` event.

### Chat answers

`<pf-answer>` draws one chat answer on a `pf-canvas` (from the library): the same messages, articles and grounding as `<pf-page>`, laid out as tiles. Each case study is a `pf-card` linking to its article; any other block is its own element in an outlined `pf-card` across the row (`data-span="full"`). `heading` is the visitor's question, `layout` is `column` in a message or `grid` beside the thread, `loading` shows placeholders while messages arrive. A same-site link followed from a tile fires a cancelable `pf-navigate` (the site's router takes it). `<pf-chat>` is the site's chat, in the app's sidebar: a `pf-prompt-container` over the chat state in `lib/chat.ts` (shared with the canvas page `/ask`, so answers survive moving between pages). On a wide window an answer goes to `/ask` (it fires a cancelable `pf-navigate` there); on a phone, where `/ask` is the chat's own screen, each answer is a `pf-answer` inside its message. The app sets its mode (`chat.configure`): live, it asks the agent and shows the answer API's errors in the thread (the `chat` flag); in the development mock-up it replays saved answers from `lib/a2ui/fixtures.ts`. Each answer carries its own catalog id and known case studies for grounding.

Each block element (`site/blocks/`) also works on its own: set `block` to plain block data from `lib/blocks/types.ts`.

| Element | Block |
|---|---|
| `pf-hero` | `hero` |
| `pf-intro` | `intro` |
| `pf-section-header` | `header` |
| `pf-article` | `article` (rich text via `lib/article-content.ts`) |
| `pf-image` | `image` (video for `video/*`) |
| `pf-quote` | `quote` |
| `pf-list` | `list` (`results`, `timeline`, ...) |
| `pf-code` | `code` |
| `pf-embed` | `embed` (a link card; no iframes) |
| `pf-case-studies` | `articles` |

## Base components: self-contained

Base components follow one principle: the element renders its own markup and styles in shadow DOM, and the page's content (text, links, images) goes in through slots, so it is in the server HTML (crawlers, no JavaScript) and React never has its children moved. Pages use the tags directly; there are no React wrappers that render a component's markup or hold its logic.

```html
<pf-tile><a href="/articles/design-systems">…</a></pf-tile>
```

- Extend `PfComponent` (`components/component.ts`): reactive properties, a template, styles inside.
- Components are tags: developers and AI place elements, never a component's markup built from classes, so the library controls the HTML and CSS. A stylesheet only supports its element (its look before the script loads, or parts it renders in light DOM); `tests/unit/css-components.test.ts` fails on a CSS-only component or a component class.
- A stylesheet beside the element (`components/pf-tile.css`), imported in `pages/_app.tsx`, holds only what the tag needs before its script loads (`:not(:defined)`), so nothing shifts when it upgrades.
- A page that uses a component loads it in an effect (`import(...)`), so Lit is not in the first-load bundle; `pf-button` is loaded once in `_app`.
- Read theme settings from CSS variables, not React props, so the element also works outside the site. Picking a theme's variant (which tile, which footer) stays in the app.
- Write its contract in `components/README.md` and add the tag to `types/pf-elements.d.ts`.

| Element | React component | Adds |
|---|---|---|
| `pf-button` | Self-contained: pages use the tag directly (navigation, footers, block quote, theme editor, `/elements`), no React wrapper; loaded once in `_app`, which routes the `pf-navigate` of links marked `navigation="router"` | Everything, in shadow DOM: the `<button>` or `<a>` (`mode`), slots, variants, sizes, the wipe, the sound, form submit and reset, ARIA state on the control |
| `pf-slider` | Self-contained: pages use the tag directly (the theme editor's sliders in `utils/theme-editor/controls.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the label, native range input, filled track and value; `pf-change`; form value and reset |
| `pf-tabs`, `pf-tab-panel` | Self-contained: pages use the tags directly (the theme editor's breakpoint tabs in `utils/theme-editor/sections.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the tab list built from the panels, selection (`value`, `pf-change`), arrow keys, Home and End, the panel's entrance, the secondary button sound |
| `pf-grid-picker` | Self-contained: pages use the tag directly (the theme editor's position controls in `utils/theme-editor/position.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the label, the radio grid, the sliding dot, tinted cells and their legend, arrow keys in two dimensions; `pf-change`; form value and reset |
| `pf-joystick` | Self-contained: pages use the tag directly (the theme editor's joystick control in `utils/theme-editor/controls.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the label, pad, crosshairs, knob and value; dragging with mouse, touch or pen (pointer capture) and arrow keys; `pf-change` with `{ x, y }`; form value and reset |
| `pf-dialog`, `pf-side-panel` | Self-contained: pages use the tags directly (the theme editor's save and delete dialogs; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the native `<dialog>` (`showModal()` or `show()`), header, close button, footer, close requests (`pf-close`), the open state (`pf-toggle`), `data-dialog` triggers |
| `pf-toaster` | Self-contained: the toaster service (`components/toaster.ts`) creates one per corner; the site calls it through `useToast()` in `lib/toast.ts` (loaded on first use; `_app` loads it early so the live region is ready), no React provider or component | Everything, in shadow DOM: the live region, each toast (icon, title, message, action, close button, countdown bar), timeouts held by focus (and hover, opt-in), entrance and exit, the top layer above modal dialogs |
| `pf-ticker` | Self-contained: pages use the tag directly with the text as its content (the footer in `components/footer/footer-format.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the scrolling copies, the pause button (WCAG 2.2.2), pausing on hover, focus and off screen, reduced motion. The text stays in the server HTML |
| `pf-tile` | Self-contained: the site's tile variants use the tag directly around their own markup (the reone, monks and list-img tiles in `components/tile/`), no React wrapper | The in-view trigger (`in-view`, `pf-in-view`) and the entrance rules for the tile's `pf-tile__zoom` and `pf-tile__enter` hooks. The tile, its look and its hover effects are the app's (`components/tile/tile-motion.ts`, `styles/_tiles.scss`) |
| `pf-message` | Self-contained: pages use the tag directly with the text as its content (the hero's info message in `components/blocks/block-hero.tsx`; the `/elements` demo), no React wrapper (replaces `components/base/message`) | Everything, in shadow DOM: the box, the type's icon, the heading, the close button and hiding (`pf-close`, cancelable). The text and heading stay in the server HTML |
| `pf-tooltip` | Self-contained: pages use the tag directly around a trigger (the search button in `components/search/search-launcher.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the hint popover, anchor positioning (and placement where it is missing), hover and keyboard focus, Esc, the trigger's `aria-describedby`. The content stays in the server HTML |
| `pf-relative-time` | Self-contained: pages use the tag directly around the server's date (the "Updated" line on articles in `pages/articles/[slug].tsx`; the `/elements` demo), no React wrapper | The relative text in a `<time>` in shadow DOM, kept current. The absolute date stays in the server HTML (`relative-time.ts` formats both) |
| `pf-popover` | Self-contained: pages use the tag directly with a `trigger` slot and the content (the hotspot image in `components/blocks/block-hotspot-image.tsx`; the `/elements` demo), no React wrapper | Everything, in shadow DOM: the native popover button and panel, anchor positioning (and placement where it is missing), opening on hover for mouse and pen, `open` and `pf-toggle` |
| `pf-section-nav` | Self-contained: pages use the tag directly with the section links as its content (case studies in `pages/articles/[slug].tsx`, when the theme's `sectionNav` is on; the `/elements` demo), no React wrapper (brings back the old `page-nav`) | Everything, in shadow DOM: the `nav`, the rail's button and markers, the panel, opening on hover, focus and tap, Esc, the current section as the page scrolls (`aria-current`, `pf-change`). The links stay in the server HTML |
| `pf-sidebar` | Self-contained: pages use `<pf-sidebar>`, `<pf-sidebar-menu>`, `<pf-sidebar-item>`, `<pf-sidebar-submenu>`, `<pf-sidebar-trigger>` directly (the `/elements` demo; the app's one sidebar in `components/navigation/app-sidebar.tsx`), no React wrapper | Everything, in shadow DOM: the panel, header toggle, rail, flyouts, backdrop, focus, Esc, resizing (remembered). The page's content goes in named slots |
| `pf-table` | Self-contained: pages use the tag directly around a native `<table>` (the `/elements` demo), no React wrapper | Everything, in shadow DOM: its own table drawn from the page's (cells as written), sorting with `aria-sort`, the filter field, row selection, pages, announcements. The table stays in the server HTML (`table-data.ts` reads it) |
| `pf-chart` | Self-contained: pages use the tag directly around a native `<table>`, or set `data` (the `/elements` demo), no React wrapper | Everything, in shadow DOM: the SVG (line, area, bar, pie, donut, sparkline), axes with round ticks, legend toggles, the tooltip, keys and announcements, the data as a hidden table. The table stays in the server HTML (`chart-math.ts` reads it through `table-data.ts`) |
| `pf-time-range-picker` | Self-contained: pages use the tag directly around `<option>` presets (the `/elements` demo), no React wrapper | Everything, in shadow DOM: the button, the popover panel and its placing, the presets and their keys, the custom range and its checks, the form value. The presets stay in the server HTML (`time-range.ts` resolves and labels ranges) |
| `pf-stepper` | Self-contained: pages use `<pf-stepper>` and `<pf-step>` tags directly (the `/elements` demo), no React wrapper. `readonly` shows the steps with nothing to press (it replaced the static CSS list) | Everything, in shadow DOM: the list of steps and their states, which steps can be reached, Back/Next/Finish, focus and announcements. The steps' content stays in the page |
| `pf-list-selector` | Self-contained: pages use the tag directly around `<option>`s (the `/elements` demo), no React wrapper | Everything, in shadow DOM: both listboxes, marking with keys and pointer, the move and order buttons, filters, the form value. The options stay in the server HTML (`options.ts` reads them, shared with `pf-select`) |
| `pf-tree` | Self-contained: pages use the tag directly around nested `<ul>`s, or set `items` (the `/elements` demo), no React wrapper | Everything, in shadow DOM: the `role="tree"` from the page's lists, opening and closing, the tree keys and typeahead, one choice or cascading checks, links. The lists stay in the server HTML (`tree-data.ts` reads them) |
| `pf-resizable` | Self-contained: pages use `<pf-resizable>`, `<pf-resizable-panel>` and `<pf-resizable-handle>` directly (the `/elements` demo), no React wrapper | Everything: the handles' grip, role and ARIA, dragging (pointer and keys), collapsing panels, resetting on double click, sizes remembered in localStorage. The size math is `components/resize-controller.ts`. Panel content is the page's |

Groups of controls have one Tab stop (the selected one) and move with the arrow keys (`components/keys.ts`). Their styles are in `components/pf-controls.css`. An element that reports values fires a `pf-*` event; React 19 pages listen with `onpf-*` props.

Every component is an element, form controls included: the native control sits in its shadow DOM, so typing, autofill and validation stay the browser's, and the element is form-associated. Text that must be in the server HTML (a badge's label, an accordion item's content, a message) is the tag's content, with a `:not(:defined)` rule giving the tag its shape until the script loads.

Inside a `label`, use a `span` for extra text such as a readout, never `output`: a label names the first labellable element inside it, and `output` is one.

Use Lit templates (`PfElement`, `PfBlockElement` in `site/base.ts`) only where nothing is server-rendered: the A2UI blocks above.

## Conventions

- **Prefix `pf-`, one element per file** (`components/`, `site/blocks/`), registered with a `customElements.get` guard so loading twice is safe.
- **Light DOM.** `createRenderRoot()` returns the element, so the page's styles and the theme's tokens apply and the markup stays in the document. Block styles live in `site/styles.ts` and are installed once by the first block element that connects; library styles are the CSS files in `components/`.
- **Tokens only.** Colours, fonts, easing and durations come from the theme's CSS variables (`/tokens.css`), each with a neutral fallback.
- **BEM-style classes:** `pf-block`, `pf-block__part`, `pf-block--variant`.
- **Properties without decorators.** The project compiles with `useDefineForClassFields`, so declare reactive properties with `static properties` and `declare` fields.
- **Motion.** Use the named tokens from `components/motion.ts`, never literal curves. `PfBlockElement` reveals its `revealTargets()` on scroll with the Web Animations API and the named tokens (`easing.outExpo`, `duration.slow`). Nothing is hidden under reduced motion or without IntersectionObserver.
- **Boolean attributes default to off,** as in HTML (`modeless`, not `modal="false"`). React leaves out `false` on an element that hasn't loaded yet, so a default of on would win.
- **Events about the element itself don't bubble** (`pf-close`), so a dialog nested in another can't close the outer one. Listeners check `event.target`.
- **JSDoc** on every element: `@category`, `@description`, `@prop`, `@event`.
- **Client-only.** Import from the browser (e.g. `import('../elements')` in an effect).
- **The boundary.** Nothing in `components/` imports the app, a framework or `site/`; `yarn lint` fails if it does. Code both parts need goes in `components/`.

## Checks

- `yarn test tests/unit/elements.test.ts tests/unit/pf-button.test.tsx tests/unit/pf-field.test.tsx tests/unit/pf-input-color.test.tsx tests/unit/pf-controls.test.tsx tests/unit/pf-overlays.test.tsx tests/unit/pf-display.test.tsx tests/unit/pf-tile.test.tsx tests/unit/pf-sidebar.test.tsx tests/unit/pf-resizable.test.tsx tests/unit/resize-controller.test.ts`: rendering, grounding, styles, reveal and component behaviour in happy-dom.
- `yarn size:elements`: builds an entry per component and fails when one costs more to load (the entry plus its shared chunks, gzip) than its budget: 8 KB for a light-DOM element, 23 KB for a self-contained component, 30 KB for `pf-page`. `pf-elements.js` (everything) is reported, not budgeted.
- `yarn storybook` (`yarn build-storybook` in CI): a story per component in `packages/elements/stories/<tag>.stories.ts`, with controls for its attributes, a story per variant and state, its `pf-*` events in the Actions panel and every site theme in the toolbar. `tests/unit/stories-coverage.test.ts` fails when a registered tag or a CSS-only component has no story. A new component adds its stories file.
- `yarn test:elements` (in CI): each component's behaviour in Chromium, from `packages/elements/src/test/<tag>.e2e.ts` beside the component. Its fixture page, `<tag>.e2e.html`, loads the element from source (`../<tag>.ts`) and its stylesheet, with markup as a page would write it; Vite serves the folder (`test/vite.config.ts`). The helpers in `test/e2e.ts` open a fixture once its elements have rendered and record the `pf-*` events fired, which `events()` and `lastEvent()` read. Specs find things by role and name, as a person using a screen reader would. `tests/unit/e2e-coverage.test.ts` fails when a component module has no spec or fixture. A new component adds both.
- `yarn examples`: the example app (`packages/elements/examples/vanilla/`), the components on plain HTML pages with no framework, one per group, with a theme picker and an event log. `yarn build-examples` builds it, in CI.
- `/elements` in development: every Button variant, the form inputs, the editor controls, dialogs and toasts, the ticker and popover, the sidebar, the resizable panels, and the sample answer from `/a2ui` rendered by `<pf-page>`.
