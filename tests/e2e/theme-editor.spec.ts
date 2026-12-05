import { test, expect } from '@playwright/test';

// The theme editor only exists in development.
test('theme editor opens and renders its sections without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const open = page.getByRole('button', { name: 'Open theme editor' });
  test.skip((await open.count()) === 0, 'Theme editor is development only');
  await open.click();

  const dialog = page.locator('[aria-labelledby="theme-editor-title"]');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('fieldset').first()).toBeVisible();
  expect(await dialog.locator('fieldset').count()).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});
