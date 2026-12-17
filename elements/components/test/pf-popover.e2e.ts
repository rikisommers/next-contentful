import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-popover', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-popover'));

  test('its button opens and closes the panel', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Kitchen details' });
    await button.click();
    await expect(page.getByText('Kitchen bench, oak.')).toBeVisible();
    expect((await lastEvent(page, 'pf-toggle')).detail).toMatchObject({ open: true });
    await button.click();
    await expect(page.getByText('Kitchen bench, oak.')).toBeHidden();
  });

  test('Esc closes it and focus stays on its button', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Kitchen details' });
    await button.click();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Kitchen bench, oak.')).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('sits beside its button, on the chosen side', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Kitchen details' });
    await button.click();
    const [b, p] = await Promise.all([button.boundingBox(), page.locator('#click [part="panel"]').boundingBox()]);
    expect(p!.x).toBeGreaterThanOrEqual(b!.x + b!.width - 1);
  });

  test('hover: opens while the pointer rests on its button', async ({ page }) => {
    await page.getByRole('button', { name: 'Hall details' }).hover();
    await expect(page.getByText('Hall table, walnut.')).toBeVisible();
    await page.mouse.move(700, 700);
    await expect(page.getByText('Hall table, walnut.')).toBeHidden();
  });
});
