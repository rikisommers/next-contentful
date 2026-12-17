import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-removable-chip', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-removable-chip'));

  test('its button asks to remove it, and focus moves to the next chip', async ({ page }) => {
    await page.getByRole('button', { name: 'Remove TypeScript' }).click();
    expect((await lastEvent(page, 'pf-remove')).detail).toMatchObject({ value: 'ts' });
    await expect(page.getByText('TypeScript')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Remove Lit' })).toBeFocused();
  });

  test('a cancelled remove keeps it', async ({ page }) => {
    await page.evaluate(() => ((window as unknown as { keepLit: boolean }).keepLit = true));
    await page.getByRole('button', { name: 'Remove Lit' }).click();
    await expect(page.getByRole('button', { name: 'Remove Lit' })).toBeVisible();
  });

  test('disabled: no remove button', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Locked/ })).toHaveCount(0);
  });
});
