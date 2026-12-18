/**
 * The label row, hint and error that every field and option group shares: styles, and the info
 * button with its tooltip. Apart from `input-base.ts` so the groups don't load the inputs' base.
 * @module elements/components/field-head
 */
import { css, html, nothing, type TemplateResult } from 'lit';

/** The label row, hint and error every field and group shares (`.head`, `.label`, `.required`, `.info`, `.hint`, `.error`, `.sr`). */
export const fieldHeadStyles = css`

    :host { display: block; color: var(--token-text-foreground, var(--text-color, inherit)); font-size: 0.875rem; }
    :host([hidden]) { display: none; }
    :host([disabled]) { opacity: 0.5; }
    .head { align-items: center; display: flex; gap: 0.25rem; margin-bottom: 0.25rem; }
    .label { display: block; font-weight: 500; }
    .required { color: var(--token-text-error, var(--pf-error-color, #b91c1c)); margin-inline-start: 0.125rem; }
    .hint { color: var(--token-text-muted, var(--subtext-color, inherit)); display: block; font-size: 0.75rem; margin: -0.125rem 0 0.25rem; }
    .error { color: var(--token-text-error, var(--pf-error-color, #b91c1c)); display: block; font-size: 0.75rem; margin-top: 0.25rem; }
    .info {
      align-items: center;
      background: none;
      border: 0;
      border-radius: 50%;
      color: inherit;
      cursor: help;
      display: inline-flex;
      height: 1.125rem;
      justify-content: center;
      opacity: 0.7;
      padding: 0;
      width: 1.125rem;
    }
    .info svg { height: 0.875rem; width: 0.875rem; }
    .sr {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
    pf-tooltip:not(:defined) > :not([slot]) { display: none; }
    .info:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 1px; }
`;

const INFO_ICON = html`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25V11M8 5h.01"/></svg>`;

/** The info button and its tooltip, beside a label. */
export function renderInfo(text: string | undefined, label: string): TemplateResult | typeof nothing {
  // The tooltip loads only for a field that has info text; its text stays hidden until it does.
  if (text) import('./pf-tooltip');
  return text
    ? html`<pf-tooltip position="top"><button type="button" slot="trigger" class="info" part="info" data-name="input-info" aria-label=${label}
        >${INFO_ICON}</button><span>${text}</span></pf-tooltip>`
    : nothing;
}
