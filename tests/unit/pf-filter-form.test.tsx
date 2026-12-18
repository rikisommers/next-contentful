import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-filter-form';
import '../../elements/components/pf-table';
import type { PfFilterForm } from '../../elements/components/pf-filter-form';
import type { PfTable } from '../../elements/components/pf-table';
import {
  allComplete,
  describeFilter,
  matchesFilters,
  normalizeFilters,
  removeFilter,
  type FilterGroup,
} from '../../elements/components/filter-tree';

afterEach(() => document.body.replaceChildren());

const FIELDS = `
  <option value="name">Name</option>
  <optgroup label="Status" data-key="status"><option value="live">Live</option><option value="beta">Beta</option></optgroup>`;

const tree: FilterGroup = {
  id: 'root',
  logic: 'and',
  children: [
    { id: 'c1', field: 'status', operator: 'is', value: 'Live' },
    { id: 'g1', logic: 'or', children: [
      { id: 'c2', field: 'name', operator: 'contains', value: 'at' },
      { id: 'c3', field: 'name', operator: 'is', value: 'Émile' },
    ] },
  ],
};

describe('filter tree', () => {
  it('matches rows with and, or, is, is not and contains', () => {
    expect(matchesFilters({ status: 'live', name: 'Atlas' }, tree)).toBe(true);
    expect(matchesFilters({ status: 'Live', name: 'emile' }, tree)).toBe(true);
    expect(matchesFilters({ status: 'Beta', name: 'Atlas' }, tree)).toBe(false);
    expect(matchesFilters({ status: 'Live', name: 'Cobalt' }, tree)).toBe(false);
    const not: FilterGroup = { id: 'r', logic: 'and', children: [{ id: 'x', field: 'status', operator: 'is-not', value: 'beta' }] };
    expect(matchesFilters({ status: 'Live' }, not)).toBe(true);
    expect(matchesFilters({ status: 'Beta' }, not)).toBe(false);
    expect(matchesFilters({ status: 'Beta' }, { id: 'r', logic: 'or', children: [] })).toBe(true);
  });

  it('tidies, removes and checks conditions', () => {
    const one = removeFilter(tree, 'c3');
    expect(normalizeFilters(one).children[1]).toEqual({ id: 'c2', field: 'name', operator: 'contains', value: 'at' });
    expect(normalizeFilters(removeFilter(removeFilter(tree, 'c2'), 'c3')).children).toHaveLength(1);
    expect(allComplete(tree)).toBe(true);
    expect(allComplete({ ...tree, children: [{ id: 'z', field: 'name', operator: 'is', value: ' ' }] })).toBe(false);
    expect(describeFilter({ id: 'c', field: 'status', operator: 'is-not', value: 'live' }, [{ key: 'status', label: 'Status', options: [{ value: 'live', label: 'Live' }] }]))
      .toBe('Status is not Live');
  });
});

describe('pf-filter-form', () => {
  const mount = async (attrs = '') => {
    document.body.innerHTML = `<pf-filter-form ${attrs}>${FIELDS}</pf-filter-form>`;
    const el = document.querySelector('pf-filter-form') as PfFilterForm;
    await new Promise((resolve) => setTimeout(resolve));
    await el.updateComplete;
    const root = el.shadowRoot!;
    const button = (name: string) => [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.trim() === name)!;
    const click = async (name: string) => {
      button(name).click();
      await el.updateComplete;
    };
    const pick = async (label: string, value: string) => {
      const control = root.querySelector<HTMLSelectElement | HTMLInputElement>(`[aria-label="${label}"]`)!;
      control.value = value;
      control.dispatchEvent(new Event(control.localName === 'input' ? 'input' : 'change'));
      await el.updateComplete;
    };
    return { el, root, button, click, pick };
  };

  it('reads typed and picked fields from the markup', async () => {
    const { el } = await mount();
    expect(el.fields).toEqual([
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status', options: [{ value: 'live', label: 'Live' }, { value: 'beta', label: 'Beta' }] },
    ]);
  });

  it('builds conditions and groups, and applies only when every one is finished', async () => {
    const { el, root, button, click, pick } = await mount();
    let submitted: FilterGroup | undefined;
    el.addEventListener('pf-submit', (e) => { submitted = (e as CustomEvent).detail.filters; });
    await click('Add condition');
    expect(button('Apply').disabled).toBe(true);
    await pick('Condition 1 field', 'status');
    // A picked field offers its options and no "contains".
    expect(root.querySelector('[aria-label="Condition 1 value"]')!.localName).toBe('select');
    expect([...root.querySelectorAll<HTMLOptionElement>('[aria-label="Condition 1 operator"] option')].map((o) => o.value)).toEqual(['is', 'is-not']);
    await pick('Condition 1 value', 'live');
    expect(button('Apply').disabled).toBe(false);
    await click('Add group');
    expect(root.activeElement?.getAttribute('aria-label')).toBe('Condition 1 field');
    const group = root.querySelectorAll('fieldset')[1];
    expect(group.querySelector('legend')!.textContent).toBe('Group 2');
    group.querySelector<HTMLSelectElement>('[aria-label="Condition 1 field"]')!.value = 'name';
    group.querySelector('[aria-label="Condition 1 field"]')!.dispatchEvent(new Event('change'));
    await el.updateComplete;
    const input = group.querySelector<HTMLInputElement>('[aria-label="Condition 1 value"]')!;
    input.value = 'at';
    input.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect(root.querySelector('.logic select')).not.toBeNull();
    root.querySelector('form')!.requestSubmit();
    // The group of one became its condition.
    expect(submitted?.children.map((c) => ('field' in c ? `${c.field}=${c.value}` : 'group'))).toEqual(['status=live', 'name=at']);
  });

  it('starts from a value, removes conditions and clears', async () => {
    const { el, root, click } = await mount();
    el.value = tree;
    await el.updateComplete;
    expect(root.querySelectorAll('.row')).toHaveLength(3);
    await click('Remove group 2');
    expect(root.querySelectorAll('.row')).toHaveLength(1);
    expect(root.activeElement?.getAttribute('aria-label')).toBe('Condition 1 field');
    await click('Clear all');
    expect(root.querySelectorAll('.row')).toHaveLength(0);
    expect(root.activeElement?.textContent?.trim()).toBe('Add condition');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('All conditions removed');
  });

  it('caps nesting at max-depth and fires pf-cancel', async () => {
    const { el, root, click } = await mount('max-depth="2"');
    let cancelled = 0;
    el.addEventListener('pf-cancel', () => cancelled++);
    await click('Add group');
    const inner = root.querySelectorAll('fieldset')[1];
    expect([...inner.querySelectorAll('button')].map((b) => b.textContent!.trim())).not.toContain('Add group');
    await click('Cancel');
    expect(cancelled).toBe(1);
  });
});

describe('pf-table filters', () => {
  it('shows only the rows that match', async () => {
    document.body.innerHTML = `<pf-table><table><thead><tr><th>Name</th><th>Status</th><th>Users</th></tr></thead><tbody>
      <tr data-id="a"><td>Atlas</td><td>Live</td><td>1,240</td></tr>
      <tr data-id="b"><td>Beacon</td><td>Beta</td><td>310</td></tr>
      <tr data-id="c"><td>Cobalt</td><td>Live</td><td>5,120</td></tr></tbody></table></pf-table>`;
    const el = document.querySelector('pf-table') as PfTable;
    await new Promise((resolve) => setTimeout(resolve));
    el.filters = { id: 'root', logic: 'and', children: [
      { id: '1', field: 'status', operator: 'is', value: 'live' },
      { id: '2', field: 'users', operator: 'contains', value: (1240).toLocaleString().slice(0, 3) },
    ] };
    await el.updateComplete;
    expect(el.visibleRows.map((r) => r.id)).toEqual(['a']);
    el.filters = null;
    await el.updateComplete;
    expect(el.visibleRows).toHaveLength(3);
  });
});
