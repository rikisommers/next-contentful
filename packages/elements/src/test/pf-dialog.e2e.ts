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

  test('resizable side panel: drag the edge or use the keys, within its limits', async ({ page }) => {
    await page.getByRole('button', { name: 'Open the resizable panel' }).click();
    const panel = page.getByRole('dialog', { name: 'Chat' });
    await expect(panel).toBeVisible();
    const handle = panel.getByRole('separator', { name: 'Resize panel' });
    // Wait for it to finish sliding in before measuring.
    const right = page.viewportSize()!.width;
    await expect.poll(async () => Math.round((await panel.boundingBox())!.x + (await panel.boundingBox())!.width)).toBe(right);
    const start = (await panel.boundingBox())!;
    expect(Math.round(start.width)).toBe(360);
    await expect(handle).toHaveAttribute('aria-valuenow', '360');

    // Dragging the left edge left widens it; the event fires once the drag ends.
    const h = (await handle.boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + 200);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width / 2 - 140, h.y + 200, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.round((await panel.boundingBox())!.width)).toBe(500);
    expect((await lastEvent(page, 'pf-resize')).detail).toEqual({ width: 500 });

    // Keys: left widens (16, or 64 with Shift), End and Home go to the limits.
    await handle.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(handle).toHaveAttribute('aria-valuenow', '516');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', '452');
    await page.keyboard.press('End');
    await expect.poll(async () => Math.round((await panel.boundingBox())!.width)).toBe(800);
    await page.keyboard.press('Home');
    await expect(handle).toHaveAttribute('aria-valuenow', '360');

    // Set from script, it is clamped to its limits too.
    await page.locator('#wide').evaluate((el) => ((el as unknown as { width: number }).width = 5000));
    await expect.poll(async () => Math.round((await panel.boundingBox())!.width)).toBe(800);
  });
});
