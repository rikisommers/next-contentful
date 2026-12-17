import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-tooltip', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tooltip'));

  test('describes its trigger', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Search' })).toHaveAccessibleDescription('Search the site');
  });

  test('shows on keyboard focus and hides on Esc', async ({ page }) => {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Search' })).toBeFocused();
    const tip = page.locator('#tip').getByRole('tooltip');
    await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });

  test('shows on hover, above its trigger, and hides when the pointer leaves', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Search' });
    await page.mouse.move(600, 600);
    await button.hover();
    const tip = page.locator('#tip').getByRole('tooltip');
    await expect(tip).toBeVisible();
    const [b, t] = await Promise.all([button.boundingBox(), tip.boundingBox()]);
    expect(t!.y + t!.height).toBeLessThanOrEqual(b!.y + 1);
    await page.mouse.move(600, 600);
    await expect(tip).toBeHidden();
  });

  test('disabled: never shows', async ({ page }) => {
    await page.getByRole('button', { name: 'Off' }).hover();
    await page.getByRole('button', { name: 'Off' }).focus();
    await expect(page.locator('#off').getByRole('tooltip')).toBeHidden();
  });
});
