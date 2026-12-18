import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-chip';
import '../../elements/components/pf-description-list';
import '../../elements/components/pf-skeleton';
import '../../elements/components/pf-stepper';
import type { PfChip, PfChipGroup } from '../../elements/components/pf-chip';
import type { PfDescriptionList } from '../../elements/components/pf-description-list';
import type { PfSkeleton } from '../../elements/components/pf-skeleton';
import type { PfStepper } from '../../elements/components/pf-stepper';

afterEach(() => document.body.replaceChildren());

const settle = async (...els: Element[]) => {
  for (const el of els) await (el as unknown as { updateComplete: Promise<unknown> }).updateComplete;
};

describe('pf-chip', () => {
  it('is plain text, a link with href, or a toggle button', async () => {
    document.body.innerHTML = '<pf-chip id="a">Plain</pf-chip><pf-chip id="b" href="/tags/lit" selected>Lit</pf-chip><pf-chip id="c" toggle>Open</pf-chip>';
    const [a, b, c] = Array.from(document.querySelectorAll<PfChip>('pf-chip'));
    await settle(a, b, c);
    expect(a.shadowRoot!.querySelector('a, button')).toBeNull();
    const link = b.shadowRoot!.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/tags/lit');
    expect(link.getAttribute('aria-current')).toBe('page');
    const button = c.shadowRoot!.querySelector('button')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    const changes: unknown[] = [];
    c.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail));
    button.click();
    await c.updateComplete;
    expect(c.selected).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(changes).toEqual([{ selected: true }]);
  });

  it('a group is a named list of chips', async () => {
    document.body.innerHTML = '<pf-chip-group label="Skills"><pf-chip>A</pf-chip><pf-chip>B</pf-chip></pf-chip-group>';
    const group = document.querySelector<PfChipGroup>('pf-chip-group')!;
    await settle(group);
    await new Promise((r) => setTimeout(r));
    expect(group.getAttribute('role')).toBe('list');
    expect(group.getAttribute('aria-label')).toBe('Skills');
    expect(Array.from(group.children).map((c) => c.getAttribute('role'))).toEqual(['listitem', 'listitem']);
  });
});

describe('pf-description-list', () => {
  it('renders terms and details, and reflects its layout', async () => {
    document.body.innerHTML = '<pf-description-list label="Project"><pf-description-item term="Client">Studio</pf-description-item></pf-description-list>';
    const list = document.querySelector<PfDescriptionList>('pf-description-list')!;
    const item = list.querySelector('pf-description-item')!;
    await settle(list, item);
    expect(list.getAttribute('layout')).toBe('rows');
    expect(list.getAttribute('aria-label')).toBe('Project');
    expect(item.getAttribute('role')).toBe('listitem');
    expect(item.shadowRoot!.querySelector('[role="term"]')!.textContent).toBe('Client');
    expect(item.shadowRoot!.querySelector('[role="definition"] slot')).not.toBeNull();
  });
});

describe('pf-skeleton', () => {
  it('is hidden from screen readers and draws its lines, the last shorter', async () => {
    document.body.innerHTML = '<pf-skeleton lines="3"></pf-skeleton><pf-skeleton shape="circle" lines="3"></pf-skeleton>';
    const [text, circle] = Array.from(document.querySelectorAll<PfSkeleton>('pf-skeleton'));
    await settle(text, circle);
    expect(text.getAttribute('aria-hidden')).toBe('true');
    const bones = text.shadowRoot!.querySelectorAll('.bone');
    expect(bones).toHaveLength(3);
    expect(bones[2].classList.contains('short')).toBe(true);
    expect(circle.shadowRoot!.querySelectorAll('.bone')).toHaveLength(1);
  });
});

describe('pf-stepper readonly', () => {
  it('shows the steps with nothing to press and no panel', async () => {
    document.body.innerHTML = `<pf-stepper readonly label="Checkout" value="details">
      <pf-step value="cart" label="Cart" complete></pf-step><pf-step value="details" label="Details"></pf-step></pf-stepper>`;
    const stepper = document.querySelector<PfStepper>('pf-stepper')!;
    await settle(stepper);
    await new Promise((r) => setTimeout(r));
    await settle(stepper);
    const root = stepper.shadowRoot!;
    expect(root.querySelectorAll('li')).toHaveLength(2);
    expect(root.querySelector('button')).toBeNull();
    expect(root.querySelector('.panel')).toBeNull();
    expect(root.querySelector('[aria-current="step"]')!.textContent).toContain('Details');
  });
});
