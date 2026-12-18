/**
 * The look shared by checkboxes, radios and their groups: a row with the native control, its label
 * and a hint under the label; and the group's option layouts (column, row, grid).
 * @module elements/components/choice
 */
import { css } from 'lit';

/** How a group lays out its options. */
export type ChoiceLayout = 'column' | 'row' | 'grid';

export const choiceStyles = css`
  :host { color: var(--token-text-foreground, var(--text-color, inherit)); display: block; font-size: 0.875rem; }
  :host([hidden]) { display: none; }
  .choice { align-items: flex-start; cursor: pointer; display: inline-flex; gap: 0.5rem; line-height: 1.25rem; }
  .choice[data-disabled] { cursor: not-allowed; opacity: 0.5; }
  .choice[data-readonly] { cursor: default; }
  .control {
    accent-color: var(--token-state-active-accent, var(--accent-pri, currentColor));
    cursor: inherit;
    flex: none;
    height: 1rem;
    margin: 0.125rem 0 0;
    width: 1rem;
  }
  .control:focus-visible { outline: 2px solid var(--token-state-active-accent, var(--accent-pri, currentColor)); outline-offset: 2px; }
  .text { display: flex; flex-direction: column; }
  :host([hide-label]) .text { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }
  .hint { color: var(--token-text-muted, var(--subtext-color, inherit)); font-size: 0.75rem; line-height: 1rem; }
`;

export const choiceGroupStyles = css`
  .options { display: flex; flex-direction: column; gap: 0.5rem; }
  :host([layout='row']) .options { flex-flow: row wrap; gap: 0.5rem 1.25rem; }
  :host([layout='grid']) .options { display: grid; gap: 0.5rem 1.25rem; grid-template-columns: repeat(var(--pf-choice-columns, 3), minmax(0, 1fr)); }
  :host([disabled]) .head { opacity: 0.5; }
`;
