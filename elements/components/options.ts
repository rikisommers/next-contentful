/**
 * Choices written as `<option>`s and `<optgroup>`s, for the elements that read them (`pf-select`,
 * `pf-list-selector`), so the choices are in the server HTML. No DOM beyond reading.
 * @module elements/components/options
 */

/** One choice, as read from the page's `<option>`s or set through `options`. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** The `<optgroup>` label it sits under, if any. */
  group?: string;
}

/** Case- and accent-insensitive text for matching what's typed. */
export const fold = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** The options written in the page: `<option>`s, directly or in `<optgroup>`s. */
export function readOptions(host: Element): { options: SelectOption[]; selected: string[] } {
  const options: SelectOption[] = [];
  const selected: string[] = [];
  const add = (el: HTMLOptionElement, group?: string, groupDisabled = false) => {
    const label = (el.getAttribute('label') ?? el.textContent ?? '').trim();
    const value = el.getAttribute('value') ?? label;
    options.push({ value, label, disabled: groupDisabled || el.hasAttribute('disabled'), group });
    if (el.hasAttribute('selected')) selected.push(value);
  };
  for (const child of host.children) {
    if (child.localName === 'option') add(child as HTMLOptionElement);
    else if (child.localName === 'optgroup') {
      const group = child.getAttribute('label') ?? '';
      for (const option of child.querySelectorAll(':scope > option')) add(option as HTMLOptionElement, group, child.hasAttribute('disabled'));
    }
  }
  return { options, selected };
}
