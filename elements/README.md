# Lit elements (`pf-*`)

Web components that render the site's A2UI catalog blocks without React: in an MCP view, a page on another site, or anywhere a standalone module can load. They follow the ATUI component library's conventions (light DOM, one element per component, JSDoc on every element).

## Use

```html
<script type="module" src="/pf-elements.js"></script>
<pf-page catalog-id="https://example.com/a2ui/catalog.json" base="https://example.com"></pf-page>
<script type="module">
  const page = document.querySelector('pf-page');
  page.articles = { 'design-systems': { slug: 'design-systems', title: 'Design Systems' } };
  page.messages = [/* A2UI v1.0 messages */];
  page.addEventListener('pf-issues', (e) => console.warn(e.detail));
</script>
```

`<pf-page>` applies the messages and turns the surface into blocks through `lib/blocks/from-a2ui.ts`, the same grounding the site uses: case-study cards only for slugs in `articles`, images only from Contentful, links and embeds only over https. Anything left out is reported in a `pf-issues` event.

Each block element also works on its own: set `block` to plain block data from `lib/blocks/types.ts`.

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

## Base components: enhance, don't render

Base components used on the site's pages enhance HTML that React renders on the server, instead of rendering their own. The markup inside the tag works and is styled before any JavaScript; the element only adds behaviour once its script loads. Nothing pops in late, crawlers see the links, and the page still works if the script fails.

```html
<pf-button><a class="pf-button pf-button--primary pf-button--wipe" href="/contact">Get in touch</a></pf-button>
```

- Extend `PfEnhancer` (`base.ts`): reactive properties, light DOM, no template.
- The look and any CSS-only effects go in a stylesheet beside the element (`components/pf-button.css`), imported in `pages/_app.tsx` so it applies on first paint.
- The React component renders the markup inside the tag and loads the element in an effect (`import(...)`), so Lit is not in the first-load bundle.
- Read theme settings from CSS variables (`cssVar()`), not React props, so the element also works outside the site.
- Add the tag to `jsx.d.ts`.

| Element | React component | Adds |
|---|---|---|
| `pf-button` | `components/base/button/button.tsx` (`effect="wipe"`, `sound`) | The theme's click sound (`--audio-enabled`, `--audio-volume`, `--audio-primary-button`) |
| `pf-slider` | `components/base/form/slider-input.tsx` | Keeps the filled track (`--pf-progress`) and the value readout in step while dragging |
| `pf-tabs` | `components/base/form/button-group.tsx` | Arrow keys, Home and End between `role="tab"` buttons; the theme's secondary button sound |
| `pf-grid-picker` | `components/base/form/grid-picker.tsx` (used by `position-input` and `position-input-with-span`) | Arrow keys in two dimensions across a radio grid; the dot's slide is CSS |
| `pf-joystick` | `components/base/form/joystick-input.tsx` | Dragging with mouse, touch or pen (pointer capture) and arrow keys; fires `pf-change` with `{ x, y }` |

| `pf-dialog` | `components/base/modal.tsx` | Opens a native `<dialog>`: `showModal()` (page inert, focus kept inside) or, with `modeless`, `show()` for a side panel. Esc, the backdrop and `data-close` buttons fire `pf-close`; the owner closes it |
| `pf-toast` | `components/base/toast/toast.tsx` | The auto-dismiss timer, paused while hovered or focused; the exit animation; then `pf-dismiss` |

Groups of controls have one Tab stop (the selected one) and move with the arrow keys (`components/keys.ts`). Their styles are in `components/pf-controls.css`. An element that reports values fires a `pf-*` event; the React wrapper listens with a ref.

Not every component needs an element. Text, checkbox, select and colour inputs are native controls styled by `pf-field` classes (`components/pf-field.css`): a `label.pf-field` holding a text `span` and a `.pf-field__control`, with `pf-field--bare` when the control is named another way. Add an element only for behaviour HTML and CSS can't give.

Inside a `label`, use a `span` for extra text such as a readout, never `output`: a label names the first labellable element inside it, and `output` is one.

Use Lit templates (`PfElement`, `PfBlockElement`) only where nothing is server-rendered: the A2UI blocks above, and later the modal and toast.

## Conventions

- **Prefix `pf-`, one element per file** in `blocks/`, registered with a `customElements.get` guard so loading twice is safe.
- **Light DOM.** `createRenderRoot()` returns the element, so the page's styles and the theme's tokens apply and the markup stays in the document. Styles live in `styles.ts` and are installed once by the first element that connects.
- **Tokens only.** Colours, fonts, easing and durations come from the theme's CSS variables (`/tokens.css`), each with a neutral fallback.
- **BEM-style classes:** `pf-block`, `pf-block__part`, `pf-block--variant`.
- **Properties without decorators.** The project compiles with `useDefineForClassFields`, so declare reactive properties with `static properties` and `declare` fields.
- **Motion.** `PfBlockElement` reveals its `revealTargets()` on scroll with the Web Animations API and the named tokens (`easing.outExpo`, `duration.slow`). Nothing is hidden under reduced motion or without IntersectionObserver.
- **Boolean attributes default to off,** as in HTML (`modeless`, not `modal="false"`). React leaves out `false` on an element that hasn't loaded yet, so a default of on would win.
- **Events about the element itself don't bubble** (`pf-close`), so a dialog nested in another can't close the outer one. Listeners check `event.target`.
- **JSDoc** on every element: `@category`, `@description`, `@prop`, `@event`.
- **Client-only.** Import from the browser (e.g. `import('../elements')` in an effect).

## Checks

- `yarn test tests/unit/elements.test.ts tests/unit/pf-button.test.tsx tests/unit/pf-field.test.tsx tests/unit/pf-controls.test.tsx`: rendering, grounding, styles, reveal and button behaviour in happy-dom.
- `yarn size:elements`: builds `pf-elements.js` and fails above 30 KB gzip.
- `/elements` in development: every Button variant, the form inputs, the editor controls, and the sample answer from `/a2ui` rendered by `<pf-page>`.
