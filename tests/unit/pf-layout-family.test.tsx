import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../elements/components/pf-empty-state';
import '../../elements/components/pf-list-item';
import '../../elements/components/pf-layout';
import '../../elements/components/pf-src-dest';
import type { PfEmptyState } from '../../elements/components/pf-empty-state';
import type { PfListItem } from '../../elements/components/pf-list-item';
import type { PfLayout } from '../../elements/components/pf-layout';
import type { PfSrcDest } from '../../elements/components/pf-src-dest';

afterEach(() => document.body.replaceChildren());

const make = async <T extends HTMLElement>(markup: string, tag: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T & { updateComplete: Promise<unknown> };
  await el.updateComplete;
  return el;
};

describe('pf-empty-state', () => {
  it('draws the picture for its type, the heading and the text', async () => {
    const el = await make<PfEmptyState>('<pf-empty-state type="no-results" heading="No matches" content="Try fewer filters."></pf-empty-state>', 'pf-empty-state');
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="picture"] svg')).not.toBeNull();
    expect(root.querySelector('[part="heading"]')!.localName).toBe('p');
    expect(root.querySelector('[part="content"]')!.textContent).toBe('Try fewer filters.');
    el.level = 3;
    await el.updateComplete;
    expect(root.querySelector('[part="heading"]')!.localName).toBe('h3');
  });

  it('while loading, shows a spinner and announces the text as a status', async () => {
    const el = await make<PfEmptyState>('<pf-empty-state loading heading="Loading projects"></pf-empty-state>', 'pf-empty-state');
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="spinner"]')).not.toBeNull();
    expect(root.querySelector('[role="status"]')!.textContent).toContain('Loading projects');
    expect(root.querySelector('[part="container"]')!.getAttribute('aria-busy')).toBe('true');
  });
});

describe('pf-list-item', () => {
  it('is a list item inside a list, and shows its parts', async () => {
    document.body.innerHTML = '<div role="list"><pf-list-item item-prefix="IP" item-title="10.0.0.12" subtitle="Office" content="Static"></pf-list-item></div><pf-list-item id="alone" item-title="Alone"></pf-list-item>';
    const [inList, alone] = Array.from(document.querySelectorAll<PfListItem>('pf-list-item'));
    await inList.updateComplete;
    await alone.updateComplete;
    expect(inList.getAttribute('role')).toBe('listitem');
    expect(alone.hasAttribute('role')).toBe(false);
    const root = inList.shadowRoot!;
    expect(['prefix', 'title', 'subtitle'].map((p) => root.querySelector(`[part="${p}"]`)!.textContent)).toEqual(['IP', '10.0.0.12', 'Office']);
    expect(root.querySelector('[data-name="content"]')!.textContent).toBe('Static');
  });

  it('selectable: focusable, a button outside a list, and Enter clicks it', async () => {
    const el = await make<PfListItem>('<pf-list-item selectable item-title="Open"></pf-list-item>', 'pf-list-item');
    expect(el.getAttribute('role')).toBe('button');
    expect(el.tabIndex).toBe(0);
    const click = vi.fn();
    el.addEventListener('click', click);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(click).toHaveBeenCalledTimes(1);
    el.selectable = false;
    await el.updateComplete;
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('tabindex')).toBe(false);
  });
});

describe('pf-layout', () => {
  it('renders the slots of its template', async () => {
    const el = await make<PfLayout>('<pf-layout></pf-layout>', 'pf-layout');
    const slots = () => Array.from(el.shadowRoot!.querySelectorAll('slot')).map((s) => s.name);
    expect(el.getAttribute('template')).toBe('master-detail');
    expect(slots()).toEqual(['master', 'detail']);
    el.template = 'tabset';
    await el.updateComplete;
    expect(slots()).toEqual(['tabset-navigation', 'tabset-content']);
    el.template = 'content-container';
    await el.updateComplete;
    expect(slots()).toEqual(['']);
  });
});

describe('pf-src-dest', () => {
  it('reads source, arrows and destination in order', async () => {
    const el = await make<PfSrcDest>('<pf-src-dest src-text="A" src-subtitle="LAN" dest-text="B"></pf-src-dest>', 'pf-src-dest');
    const arrows = el.shadowRoot!.querySelector('[part="arrows"]')!;
    expect(arrows.getAttribute('role')).toBe('img');
    expect(arrows.getAttribute('aria-label')).toBe('to and from');
    expect(el.shadowRoot!.querySelector('[part="row"]')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('A LAN B');
    el.oneWay = true;
    await el.updateComplete;
    expect(arrows.getAttribute('aria-label')).toBe('to');
  });
});
