import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

type Toaster = { [k: string]: (...a: unknown[]) => unknown };
const toast = (page: Page, fn: string, ...args: unknown[]) =>
  page.evaluate(([f, a]) => {
    const s = (window as unknown as { ToasterService: Toaster }).ToasterService;
    const options = (a as unknown[])[1] as Record<string, unknown> | undefined;
    if (options?.undo) options.action = { label: 'Undo', onTrigger: () => s.success('Restored') };
    s[f as string](...(a as unknown[]));
  }, [fn, args] as const);

test.describe('pf-toaster', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, 'pf-toaster');
    await page.waitForFunction(() => 'ToasterService' in window);
  });

  test('shows a toast in a live region, and it goes after its timeout', async ({ page }) => {
    await toast(page, 'success', 'Theme saved', { title: 'Saved', timeout: 800 });
    await expect(page.getByText('Theme saved')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Theme saved' })).toHaveCount(1);
    await expect(page.getByText('Theme saved')).toBeHidden({ timeout: 3000 });
    expect(await lastEvent(page, 'pf-dismiss')).toBeTruthy();
  });

  test('its action runs and its close button removes it', async ({ page }) => {
    await toast(page, 'warning', 'Theme deleted', { timeout: 0, undo: true, closeButton: true });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Restored')).toBeVisible();
    await toast(page, 'error', 'Could not save', { timeout: 0, closeButton: true });
    const box = page.locator('[part="toast"]').filter({ hasText: 'Could not save' });
    await box.locator('[part="close"]').click();
    await expect(page.getByText('Could not save')).toBeHidden();
  });

  test('pauses while hovered', async ({ page }) => {
    await toast(page, 'info', 'Hold me', { timeout: 700, pauseOnHover: true });
    await page.getByText('Hold me').hover();
    await page.waitForTimeout(1200);
    await expect(page.getByText('Hold me')).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page.getByText('Hold me')).toBeHidden({ timeout: 3000 });
  });

  test('stacks toasts in their corner', async ({ page }) => {
    await toast(page, 'info', 'One', { position: 'top-right', timeout: 0 });
    await toast(page, 'info', 'Two', { position: 'top-right', timeout: 0 });
    const [a, b] = await Promise.all([page.getByText('One').boundingBox(), page.getByText('Two').boundingBox()]);
    expect(a!.x + a!.width).toBeGreaterThan(page.viewportSize()!.width - 400);
    expect(a!.y).toBeLessThan(200);
    expect(Math.abs(a!.y - b!.y)).toBeGreaterThan(10);
  });
});
