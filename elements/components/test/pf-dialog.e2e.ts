import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-dialog', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-dialog'));

  test('opens from its data-dialog trigger, focuses inside, and Esc closes it and returns focus', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Open the dialog' });
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'Save theme' });
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('save')!.contains(document.activeElement) || document.activeElement === document.getElementById('save'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    expect((await lastEvent(page, 'pf-close')).detail).toMatchObject({ reason: 'escape' });
    expect((await lastEvent(page, 'pf-toggle')).detail).toMatchObject({ open: false });
  });

  test('a data-close button and the close button close it', async ({ page }) => {
    await page.getByRole('button', { name: 'Open the dialog' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog', { name: 'Save theme' })).toBeHidden();
    await page.getByRole('button', { name: 'Open the dialog' }).click();
    await page.locator('#save').locator('[part="close"]').click();
    await expect(page.getByRole('dialog', { name: 'Save theme' })).toBeHidden();
  });

  test('is modal: the page behind is inert', async ({ page }) => {
    await page.getByRole('button', { name: 'Open the dialog' }).click();
    await expect(page.getByRole('dialog', { name: 'Save theme' })).toBeVisible();
    await page.getByRole('button', { name: 'Open the panel' }).click({ force: true, timeout: 2000 }).catch(() => {});
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();
  });

  test('persistent: Esc does not close it, its own button does', async ({ page }) => {
    await page.getByRole('button', { name: 'Open the persistent dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Locked' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();
  });

  test('side panel: opens at the edge and closes on its backdrop', async ({ page }) => {
    await page.getByRole('button', { name: 'Open the panel' }).click();
    const panel = page.getByRole('dialog', { name: 'Filters' });
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(Math.round(box.x + box.width)).toBeGreaterThanOrEqual(width - 1);
    await page.mouse.click(10, 300);
    await expect(panel).toBeHidden();
    expect((await lastEvent(page, 'pf-close')).detail).toMatchObject({ reason: 'backdrop' });
  });
});
