import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-select', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-select'));

  test('opens a list of the options and takes one by pointer', async ({ page }) => {
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('option', { name: 'Durian' })).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('option', { name: 'Cherry' }).click();
    await expect(page.getByRole('listbox')).toBeHidden();
    expect((await lastEvent(page, 'pf-change')).target).toBe('fruit');
    expect(await formEntries(page)).toEqual(['fruit=cherry', 'tags=ts']);
  });

  test('takes an option by keyboard', async ({ page }) => {
    await page.getByRole('combobox', { name: 'Fruit' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeHidden();
    expect(await formEntries(page)).not.toContain('fruit=banana');
  });

  test('Esc closes the list without a change', async ({ page }) => {
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    expect(await formEntries(page)).toContain('fruit=banana');
  });

  test('multiple: chosen values are chips that can be removed', async ({ page }) => {
    await page.getByRole('button', { name: 'Remove TypeScript' }).click();
    expect(await formEntries(page)).toEqual(['fruit=banana']);
  });
});
