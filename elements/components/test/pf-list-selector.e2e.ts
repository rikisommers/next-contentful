import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-list-selector', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-list-selector'));

  const available = (page: Page) => page.getByRole('listbox', { name: 'Team People' });
  const chosen = (page: Page) => page.getByRole('listbox', { name: 'Team Team' });

  test('moves a marked item to the chosen list and submits the chosen values', async ({ page }) => {
    await available(page).getByRole('option', { name: 'Ana' }).click();
    await page.getByRole('button', { name: 'Add marked' }).click();
    await expect(chosen(page).getByRole('option')).toHaveText(['Ben', 'Ana']);
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ values: ['ben', 'ana'] });
    expect(await formEntries(page)).toEqual(['team=ben', 'team=ana']);
  });

  test('stops at max', async ({ page }) => {
    await page.getByRole('button', { name: 'Add all' }).click();
    await expect(chosen(page).getByRole('option')).toHaveCount(3);
    await expect(available(page).getByRole('option')).toHaveCount(1);
  });

  test('reorders chosen items', async ({ page }) => {
    await page.getByRole('button', { name: 'Add all' }).click();
    await chosen(page).getByRole('option', { name: 'Cai' }).click();
    await page.getByRole('button', { name: 'Move up' }).click();
    await expect(chosen(page).getByRole('option')).toHaveText(['Ben', 'Cai', 'Ana']);
  });

  test('removes everything', async ({ page }) => {
    await page.getByRole('button', { name: 'Remove all' }).click();
    await expect(chosen(page).getByRole('option')).toHaveCount(0);
    expect(await formEntries(page)).toEqual([]);
  });
});
