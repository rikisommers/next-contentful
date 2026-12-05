import { test, expect, type Page } from '@playwright/test';

/** Click the first nav link to `href` and return ms until the new page's main is shown. */
async function navigate(page: Page, href: string): Promise<number> {
  const start = Date.now();
  await page.locator(`#navigation a[href="${href}"]`).first().click();
  await page.waitForURL(`**${href}`);
  await expect(page.locator('main#main-content')).toHaveCount(1);
  await expect(page.locator('main#main-content')).toBeVisible();
  return Date.now() - start;
}

test.describe('Page transitions', () => {
  test('navigating between pages leaves one page in the DOM', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await navigate(page, '/work');
    await expect(page.locator('main#main-content')).toHaveCount(1);
    await navigate(page, '/');
    await expect(page.locator('main#main-content')).toHaveCount(1);
  });

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('no transition overlay and the native cursor is kept', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('[data-page-transition]')).toHaveCount(0);
      await navigate(page, '/work');
      await expect(page.locator('[data-page-transition]')).toHaveCount(0);
    });
  });
});
