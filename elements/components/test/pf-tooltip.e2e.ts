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

test.describe('pf-tooltip, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tooltip'));

  test('data-tooltip triggers anywhere: each is described, and it shows beside the one hovered', async ({ page }) => {
    const edit = page.getByRole('button', { name: 'Edit' });
    const del = page.getByRole('button', { name: 'Delete' });
    await expect(edit).toHaveAccessibleDescription('Needs edit rights');
    await expect(del).toHaveAccessibleDescription('Needs edit rights');
    const tip = page.locator('#shared').locator('[part="tooltip"]');
    await del.hover();
    await expect(tip).toBeVisible();
    const [d, t] = [(await del.boundingBox())!, (await tip.boundingBox())!];
    expect(Math.abs(t.x + t.width / 2 - (d.x + d.width / 2))).toBeLessThan(2);
    expect(t.y + t.height).toBeLessThanOrEqual(d.y);
    await edit.hover();
    const e = (await edit.boundingBox())!;
    await expect.poll(async () => Math.abs((await tip.boundingBox())!.x + (await tip.boundingBox())!.width / 2 - (e.x + e.width / 2))).toBeLessThan(2);
    await page.mouse.move(5, 500);
    await expect(tip).toBeHidden();
    await edit.focus();
    await page.keyboard.press('Tab');
    await expect(tip).toBeVisible();
  });

  test('persist-on-click stays open through a click on its trigger, with its offset', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Copy link' });
    const tip = page.locator('#copy').locator('[part="tooltip"]');
    await button.hover();
    await expect(tip).toBeVisible();
    const [b, t] = [(await button.boundingBox())!, (await tip.boundingBox())!];
    expect(Math.round(b.y - (t.y + t.height))).toBe(16);
    await button.click();
    await expect(tip).toBeVisible();
    await expect(page.locator('#copy-text')).toHaveText('Copied');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
  });
});

