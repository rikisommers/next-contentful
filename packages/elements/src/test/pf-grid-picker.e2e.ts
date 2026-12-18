import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-grid-picker', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-grid-picker'));

  test('arrow keys move the choice across rows and columns, and it submits', async ({ page }) => {
    await page.getByRole('radio', { name: 'Row 1, column 1' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Row 1, column 2' })).toBeChecked();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Row 2, column 2' })).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: '1-1' });
    expect(await formEntries(page)).toEqual(['pos=1-1']);
  });

  test('a click picks a cell', async ({ page }) => {
    await page.getByRole('radio', { name: 'Row 3, column 3' }).click();
    await expect(page.getByRole('radio', { name: 'Row 3, column 3' })).toBeChecked();
    expect(await formEntries(page)).toEqual(['pos=2-2']);
  });
});
