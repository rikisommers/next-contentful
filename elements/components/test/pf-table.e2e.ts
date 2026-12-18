import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-table', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-table'));

  // The cells slot the page's own cells; each row's checkbox is named after its first cell.
  const names = (page: Page) =>
    page.getByRole('table', { name: 'Projects' }).getByRole('checkbox', { name: /^Select (?!all)/ })
      .evaluateAll((boxes) => boxes.map((b: Element) => b.getAttribute('aria-label')!.replace(/^Select /, '')));

  test('sorts by a column, up, down and back to as written', async ({ page }) => {
    const users = page.getByRole('columnheader', { name: 'Users' });
    await users.getByRole('button').click();
    await expect(users).toHaveAttribute('aria-sort', 'ascending');
    expect(await names(page)).toEqual(['Delta', 'Beacon', 'Ember']);
    expect((await lastEvent(page, 'pf-sort')).detail).toMatchObject({ key: 'users', direction: 'ascending' });
    await users.getByRole('button').click();
    await expect(users).toHaveAttribute('aria-sort', 'descending');
    expect(await names(page)).toEqual(['Cobalt', 'Atlas', 'Ember']);
    await users.getByRole('button').click();
    expect(await names(page)).toEqual(['Atlas', 'Beacon', 'Cobalt']);
  });

  test('filters rows as you type', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Filter rows' }).fill('elt');
    await expect.poll(() => names(page)).toEqual(['Delta']);
    expect((await lastEvent(page, 'pf-filter')).detail).toMatchObject({ filter: 'elt' });
  });

  test('pages through the rows', async ({ page }) => {
    await page.getByRole('button', { name: 'Next page' }).click();
    expect(await names(page)).toEqual(['Delta', 'Ember']);
    await expect(page.getByText('Page 2 of 2')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect((await lastEvent(page, 'pf-page')).detail).toMatchObject({ page: 2 });
  });

  test('selects rows one by one and all at once', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select Beacon' }).check();
    expect((await lastEvent(page, 'pf-selection-change')).detail).toMatchObject({ selected: ['b'] });
    const all = page.getByRole('checkbox', { name: 'Select all rows' });
    expect(await all.evaluate((el: HTMLInputElement) => el.indeterminate)).toBe(true);
    await all.check();
    expect(((await lastEvent(page, 'pf-selection-change')).detail as { selected: string[] }).selected.length).toBeGreaterThanOrEqual(3);
    await all.uncheck();
    expect((await lastEvent(page, 'pf-selection-change')).detail).toMatchObject({ selected: [] });
  });

  test('elements in cells upgrade once, without the table copying them again and again', async ({ page }) => {
    const statuses = page.locator('#statuses');
    await expect(statuses.locator('[data-pf-table-cell] pf-badge')).toHaveCount(2);
    await expect(statuses.locator('[data-pf-table-cell] pf-badge').first()).toBeVisible();
    await expect(statuses.locator('[data-pf-table-cell] pf-badge').first()).toHaveAttribute('impact', 'low');
    // The copies stay the same nodes: nothing reads the table again.
    await statuses.locator('[data-pf-table-cell] pf-badge').first().evaluate((el) => { (el as HTMLElement).dataset.marked = 'yes'; });
    await page.waitForTimeout(300);
    await expect(statuses.locator('[data-pf-table-cell] pf-badge[data-marked]')).toHaveCount(1);
  });
});
