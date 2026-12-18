import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-reload-button', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-reload-button'));

  test('is busy while the work runs (still focusable), then done', async ({ page }) => {
    const button = page.locator('#ok');
    await button.getByRole('button').click();
    await expect(button).toHaveAttribute('state', 'busy');
    await expect(button.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    await expect(button.getByRole('status')).toHaveText('Loading');
    await expect(button).toHaveAttribute('state', 'done');
    await expect(page.locator('#ok').getByRole('status')).toHaveText('Updated');
    expect((await lastEvent(page, 'pf-reloaded')).target).toBe('ok');
  });

  test('reports a failure', async ({ page }) => {
    await page.locator('#fail').getByRole('button').click();
    await expect(page.locator('#fail')).toHaveAttribute('state', 'error');
    await expect(page.locator('#fail').getByRole('status')).toHaveText("Couldn't update");
  });
});

test.describe('pf-reload-button, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-reload-button'));

  test('icon-only: named with its updates, a dot in the severity colour, and its name in a tooltip', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Reload data, Updates available' });
    await expect(button).toBeVisible();
    const dot = page.locator('#icon').locator('[part="dot"]');
    await expect(dot).toBeVisible();
    expect(await dot.evaluate((d) => getComputedStyle(d).backgroundColor)).toBe('rgb(220, 38, 38)');
    const tip = page.locator('#icon [part="tooltip"]');
    await button.hover();
    await expect(tip).toBeVisible();
    await expect(page.locator('#icon pf-tooltip > span[id]')).toHaveText('Reload data, Updates available');
    await page.locator('#icon').evaluate((el) => { (el as HTMLElement & { hasUpdates: boolean }).hasUpdates = false; });
    await expect(page.getByRole('button', { name: 'Reload data', exact: true })).toBeVisible();
    await expect(dot).toHaveCount(0);
  });
});
