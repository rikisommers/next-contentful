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
