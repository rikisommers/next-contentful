/**
 * Styles for the pf-* elements (light DOM), installed into the document once by the first element
 * that connects, so the bundle is self-contained. Every value comes from the theme's CSS variables
 * (/tokens.css), with neutral fallbacks so the markup still reads without the theme.
 * @module elements/site/styles
 */
export const ELEMENT_STYLES = `
pf-page,
pf-hero,
pf-intro,
pf-section-header,
pf-article,
pf-image,
pf-quote,
pf-list,
pf-code,
pf-embed,
pf-case-studies {
  display: block;
}

[data-pf-pending] {
  opacity: 0;
}

.pf-page {
  --pf-measure: min(65ch, calc(100% - 4rem));
  --pf-wide: min(72rem, calc(100% - 4rem));
  --pf-radius: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: clamp(2.5rem, 6vw, 5rem);
  color: var(--text-color, CanvasText);
  font-family: var(--font-family-primary, system-ui, sans-serif);
  line-height: 1.6;
}

.pf-page > * > * {
  margin-inline: auto;
  width: var(--pf-measure);
}

.pf-page h2,
.pf-page h3 {
  color: var(--heading-color, inherit);
  font-family: var(--font-family-secondary, inherit);
  line-height: 1.15;
  margin: 0;
}

/* Eyebrows */
.pf-hero__eyebrow,
.pf-section-header__eyebrow,
.pf-list__label,
.pf-embed__host {
  color: var(--subtext-color, GrayText);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin: 0;
}

/* Hero */
.pf-hero {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.pf-hero__title {
  font-size: clamp(2.25rem, 6vw, 4.5rem);
}
.pf-hero__word {
  display: inline-block;
  white-space: pre;
}
.pf-hero__word--highlight {
  color: var(--text-accent, var(--accent-pri, inherit));
}
.pf-hero__content {
  color: var(--subtext-color, inherit);
  font-size: 1.25rem;
  margin: 0;
}
.pf-hero__image {
  border-radius: var(--pf-radius);
  display: block;
  height: auto;
  max-width: 100%;
}

/* Intro */
.pf-intro {
  display: grid;
  gap: 1.5rem;
}
.pf-intro__facts {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  margin: 0;
}
.pf-intro__facts dt {
  color: var(--subtext-color, GrayText);
  font-size: 0.8rem;
}
.pf-intro__facts dd {
  margin: 0;
}

/* Section header */
.pf-section-header {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.pf-section-header__statement {
  font-size: clamp(1.5rem, 3.5vw, 2.25rem);
}

/* Article (rich text) */
.pf-article > * + * {
  margin-top: 1em;
}
.pf-article a,
.pf-embed {
  color: var(--accent-pri, LinkText);
}

/* Image */
.pf-image {
  margin-block: 0;
}
.pf-image--full {
  width: var(--pf-wide) !important;
}
.pf-image img,
.pf-image video {
  border-radius: var(--pf-radius);
  display: block;
  height: auto;
  width: 100%;
}
.pf-image figcaption,
.pf-code figcaption,
.pf-quote figcaption {
  color: var(--subtext-color, GrayText);
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

/* Quote */
.pf-quote {
  border-inline-start: 3px solid var(--accent-pri, currentColor);
  margin-block: 0;
  padding-inline-start: 1.5rem;
}
.pf-quote blockquote {
  color: var(--heading-color, inherit);
  font-size: 1.5rem;
  margin: 0;
}

/* List */
.pf-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.pf-list__title {
  font-size: 1.5rem;
}
.pf-list__intro {
  margin: 0;
}
.pf-list__items {
  display: grid;
  gap: 1rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.pf-list--results .pf-list__items {
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
}
.pf-list__item {
  background: var(--surface1, color-mix(in srgb, currentColor 5%, transparent));
  border-radius: var(--pf-radius);
  padding: 1.25rem;
}
.pf-list--timeline .pf-list__item {
  background: none;
  border-inline-start: 2px solid var(--surface2, currentColor);
  border-radius: 0;
}
.pf-list__item-title {
  display: block;
  color: var(--heading-color, inherit);
  font-weight: 600;
  margin: 0;
}
.pf-list__item-content {
  display: block;
  margin: 0.25rem 0 0;
}

/* Code */
.pf-code {
  margin-block: 0;
}
.pf-code pre {
  background: var(--surface1, color-mix(in srgb, currentColor 5%, transparent));
  border-radius: var(--pf-radius);
  font-size: 0.875rem;
  overflow-x: auto;
  padding: 1rem;
}

/* Embed (a link card) */
.pf-embed {
  background: var(--surface1, transparent);
  border: 1px solid var(--surface2, currentColor);
  border-radius: var(--pf-radius);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 1.25rem;
  text-decoration: none;
}
.pf-embed__title {
  color: var(--heading-color, inherit);
  font-weight: 600;
}
.pf-embed__caption {
  color: var(--subtext-color, inherit);
}

/* Case studies */
.pf-case-studies {
  display: grid;
  gap: 1.5rem;
  list-style: none;
  margin-block: 0;
  padding: 0;
  width: var(--pf-wide) !important;
}
.pf-case-studies--grid {
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
}
.pf-case-studies__card {
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  text-decoration: none;
}
.pf-case-studies__card img {
  aspect-ratio: 4 / 3;
  border-radius: var(--pf-radius);
  object-fit: cover;
  transition: transform var(--duration-base, 0.3s) var(--ease-out-expo, ease-out);
  width: 100%;
}
.pf-case-studies__card:hover img,
.pf-case-studies__card:focus-visible img {
  transform: scale(1.02);
}
.pf-case-studies__title {
  color: var(--heading-color, inherit);
  font-weight: 600;
}
.pf-case-studies__subtitle {
  color: var(--subtext-color, inherit);
  font-size: 0.9rem;
}
`;

const STYLE_ID = "pf-elements";

/** Adds the element styles to the document, once. */
export function installStyles(doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = ELEMENT_STYLES;
  doc.head.prepend(style);
}
