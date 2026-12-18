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
    const projects = page.locator('#projects');
    await projects.getByRole('button', { name: 'Next page' }).click();
    expect(await names(page)).toEqual(['Delta', 'Ember']);
    await expect(projects.getByText('Page 2 of 2')).toBeVisible();
    await expect(projects.getByRole('button', { name: 'Next page' })).toBeDisabled();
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

  test('hides and moves columns from the Columns panel', async ({ page }) => {
    const teams = page.getByRole('table', { name: 'Teams' });
    const headings = () => teams.getByRole('columnheader').allTextContents().then((t) => t.map((s) => s.trim()));
    await page.locator('#tools').getByRole('button', { name: 'Columns' }).click();
    const panel = page.getByRole('dialog', { name: 'Columns' });
    await expect(panel).toBeVisible();
    await panel.getByRole('checkbox', { name: 'Lead' }).uncheck();
    expect(await headings()).toEqual(['Team', 'Size']);
    expect((await lastEvent(page, 'pf-columns-change')).detail).toMatchObject({ hidden: ['lead'] });
    await panel.getByRole('button', { name: 'Move Size up' }).click();
    await panel.getByRole('button', { name: 'Move Size up' }).click();
    expect(await headings()).toEqual(['Size', 'Team']);
    await panel.getByRole('checkbox', { name: 'Team' }).uncheck();
    await expect(panel.getByRole('checkbox', { name: 'Size' })).toBeDisabled();
    await panel.getByRole('button', { name: 'Show all, as written' }).click();
    expect(await headings()).toEqual(['Team', 'Lead', 'Size']);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('downloads the rows as CSV, every page, in the columns shown', async ({ page }) => {
    await page.locator('#tools').evaluate((el) => { (el as unknown as { hiddenColumns: string[] }).hiddenColumns = ['lead']; });
    const download = page.waitForEvent('download');
    await page.locator('#tools').getByRole('button', { name: 'Export CSV' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('teams.csv');
    const text = await new Promise<string>((resolve, reject) => {
      file.createReadStream().then((stream) => {
        let body = '';
        stream.on('data', (chunk) => (body += chunk));
        stream.on('end', () => resolve(body));
        stream.on('error', reject);
      }, reject);
    });
    expect(text).toBe('Team,Size\r\nDesign,6\r\n"Platform, ""core""",9\r\nGrowth,4\r\n');
  });

  test('changes the page size', async ({ page }) => {
    const teams = page.getByRole('table', { name: 'Teams' });
    await expect(teams.getByRole('row')).toHaveCount(3);
    await page.locator('#tools').getByRole('combobox', { name: 'Rows per page' }).selectOption('5');
    await expect(teams.getByRole('row')).toHaveCount(4);
    expect((await lastEvent(page, 'pf-page-size')).detail).toMatchObject({ pageSize: 5 });
  });
});
