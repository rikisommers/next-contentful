import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-input-date', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-input-date'));

  test('a chosen date fires pf-change and submits as YYYY-MM-DD', async ({ page }) => {
    await page.getByLabel('Start').fill('2026-03-14');
    const detail = (await lastEvent(page, 'pf-change')).detail as { value: string };
    expect(detail.value).toBe('2026-03-14');
    expect(await formEntries(page)).toEqual(['start=2026-03-14']);
  });

  test('a date outside the range shows an error once the field is left, and the form is invalid', async ({ page }) => {
    await page.getByLabel('Start').fill('2025-06-01');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(page.getByRole('alert')).toHaveText(/^Choose a date on or after/);
    expect(await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).checkValidity())).toBe(false);
    await page.getByLabel('Start').fill('2026-06-01');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
