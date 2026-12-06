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

## Conventions

- **Prefix `pf-`, one element per file** in `blocks/`, registered with a `customElements.get` guard so loading twice is safe.
- **Light DOM.** `createRenderRoot()` returns the element, so the page's styles and the theme's tokens apply and the markup stays in the document. Styles live in `styles.ts` and are installed once by the first element that connects.
- **Tokens only.** Colours, fonts, easing and durations come from the theme's CSS variables (`/tokens.css`), each with a neutral fallback.
- **BEM-style classes:** `pf-block`, `pf-block__part`, `pf-block--variant`.
- **Properties without decorators.** The project compiles with `useDefineForClassFields`, so declare reactive properties with `static properties` and `declare` fields.
- **Motion.** `PfBlockElement` reveals its `revealTargets()` on scroll with the Web Animations API and the named tokens (`easing.outExpo`, `duration.slow`). Nothing is hidden under reduced motion or without IntersectionObserver.
- **JSDoc** on every element: `@category`, `@description`, `@prop`, `@event`.
- **Client-only.** Import from the browser (e.g. `import('../elements')` in an effect).

## Checks

- `yarn test tests/unit/elements.test.ts`: rendering, grounding, styles and reveal in happy-dom.
- `yarn size:elements`: builds `pf-elements.js` and fails above 30 KB gzip.
- `/elements` in development: the sample answer from `/a2ui`, rendered by `<pf-page>`.
