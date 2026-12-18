import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-filter-form', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-filter-form'));

  const form = (page: import('@playwright/test').Page) => page.getByRole('form', { name: 'Filters' });
  const rows = (page: import('@playwright/test').Page) => page.getByRole('table', { name: 'Projects' }).getByRole('row');

  test('builds conditions with the keyboard and filters a table', async ({ page }) => {
    const f = form(page);
    const apply = f.getByRole('button', { name: 'Apply' });
    await f.getByRole('button', { name: 'Add condition' }).click();
    await expect(f.getByRole('combobox', { name: 'Condition 1 field' })).toBeFocused();
    await expect(apply).toBeDisabled();
    await f.getByRole('combobox', { name: 'Condition 1 field' }).selectOption('status');
    await f.getByRole('combobox', { name: 'Condition 1 value' }).selectOption('Live');
    await apply.click();
    expect((await lastEvent(page, 'pf-submit')).detail).toMatchObject({
      filters: { logic: 'and', children: [{ field: 'status', operator: 'is', value: 'Live' }] },
    });
    await expect(rows(page)).toHaveCount(3); // the heading row and two
    await expect(page.getByRole('status').filter({ hasText: 'applied' })).toHaveText('1 condition applied');
  });

  test('joins conditions with any, in a group, and tidies on apply', async ({ page }) => {
    const f = form(page);
    await f.getByRole('button', { name: 'Add condition' }).click();
    await f.getByRole('combobox', { name: 'Condition 1 field' }).selectOption('name');
    await f.getByRole('textbox', { name: 'Condition 1 value' }).fill('beac');
    await f.getByRole('combobox', { name: 'Condition 1 operator' }).selectOption('contains');
    await f.getByRole('button', { name: 'Add group' }).click();
    const group = f.getByRole('group', { name: 'Group 2' });
    await expect(group.getByRole('combobox', { name: 'Condition 1 field' })).toBeFocused();
    // Depth 2 is the cap here: the inner group offers no Add group.
    await expect(group.getByRole('button', { name: 'Add group' })).toHaveCount(0);
    await group.getByRole('combobox', { name: 'Condition 1 field' }).selectOption('name');
    await group.getByRole('textbox', { name: 'Condition 1 value' }).fill('Atlas');
    await f.getByRole('combobox', { name: /^Match/ }).first().selectOption('or');
    await f.getByRole('button', { name: 'Apply' }).click();
    const detail = (await lastEvent(page, 'pf-submit')).detail as { filters: { logic: string; children: { field: string; value: string }[] } };
    expect(detail.filters.logic).toBe('or');
    expect(detail.filters.children.map((c) => c.value)).toEqual(['beac', 'Atlas']);
    await expect(rows(page)).toHaveCount(3);
  });

  test('removes a condition, moving focus on, and clears all', async ({ page }) => {
    const f = form(page);
    await f.getByRole('button', { name: 'Add condition' }).click();
    await f.getByRole('button', { name: 'Add condition' }).click();
    await f.getByRole('button', { name: 'Remove condition 1' }).click();
    await expect(f.getByRole('combobox', { name: 'Condition 1 field' })).toBeFocused();
    await f.getByRole('button', { name: 'Clear all' }).click();
    await expect(f.getByRole('button', { name: 'Add condition' })).toBeFocused();
    await expect(f.getByText('No conditions: every row shows.')).toBeVisible();
    await f.getByRole('button', { name: 'Cancel' }).click();
    await lastEvent(page, 'pf-cancel');
  });
});
