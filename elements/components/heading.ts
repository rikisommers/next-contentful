/**
 * A heading at a chosen level inside a shadow root (Lit can't bind a tag name), shared by
 * `pf-card` and `pf-header`.
 * @module elements/components/heading
 */
import { html, type TemplateResult } from 'lit';

export type PfHeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
const LEVELS: readonly PfHeadingLevel[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

/** The level if it's one, else the fallback. */
export const headingLevel = (value: string | undefined, fallback: PfHeadingLevel): PfHeadingLevel =>
  LEVELS.includes(value as PfHeadingLevel) ? (value as PfHeadingLevel) : fallback;

/** `<hN class part data-name>content</hN>`. */
export function renderHeading(level: PfHeadingLevel, cls: string, name: string, content: unknown): TemplateResult {
  switch (level) {
    case 'h1': return html`<h1 class=${cls} part="title" data-name=${name}>${content}</h1>`;
    case 'h2': return html`<h2 class=${cls} part="title" data-name=${name}>${content}</h2>`;
    case 'h3': return html`<h3 class=${cls} part="title" data-name=${name}>${content}</h3>`;
    case 'h4': return html`<h4 class=${cls} part="title" data-name=${name}>${content}</h4>`;
    case 'h5': return html`<h5 class=${cls} part="title" data-name=${name}>${content}</h5>`;
    default: return html`<h6 class=${cls} part="title" data-name=${name}>${content}</h6>`;
  }
}

/** Text sizes per level, for the title's own size. */
export const HEADING_SIZES: Record<PfHeadingLevel, string> = {
  h1: 'clamp(1.75rem, 4vw, 2.5rem)',
  h2: '1.75rem',
  h3: '1.375rem',
  h4: '1.125rem',
  h5: '1rem',
  h6: '0.875rem',
};
