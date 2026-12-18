import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-accordion';
import '../../elements/components/pf-loading';
import type { PfAccordion, PfAccordionItem } from '../../elements/components/pf-accordion';
import type { PfLoading } from '../../elements/components/pf-loading';

afterEach(() => document.body.replaceChildren());

describe('pf-accordion', () => {
  it('methods fire pf-toggle; setting open does not', async () => {
    document.body.innerHTML = '<pf-accordion-item label="A">x</pf-accordion-item>';
    const item = document.querySelector<PfAccordionItem>('pf-accordion-item')!;
    const seen: boolean[] = [];
    item.addEventListener('pf-toggle', (e) => seen.push((e as CustomEvent<{ open: boolean }>).detail.open));
    item.open = true;
    await item.updateComplete;
    item.hide();
    item.toggle();
    item.toggle(true);
    expect(seen).toEqual([false, true]);
  });

  it('renders items from data and finds them with the page’s own', async () => {
    document.body.innerHTML = '<pf-accordion><pf-accordion-item item-id="own"></pf-accordion-item></pf-accordion>';
    const acc = document.querySelector<PfAccordion>('pf-accordion')!;
    acc.items = [{ itemId: 'a', label: 'A' }, { itemId: 'b', label: 'B', disabled: true }];
    await acc.updateComplete;
    expect(acc.accordionItems.map((i) => i.itemId)).toEqual(['own', 'a', 'b']);
    acc.openAll();
    expect(acc.accordionItems.map((i) => i.open)).toEqual([true, true, false]);
  });
});

describe('pf-loading', () => {
  it('falls back to a spinner for an unknown variant', async () => {
    document.body.innerHTML = '<pf-loading variant="nope"></pf-loading>';
    const el = document.querySelector<PfLoading>('pf-loading')!;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('[data-name="loading-spinner"]')).not.toBeNull();
  });
});
