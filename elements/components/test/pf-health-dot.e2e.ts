import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-health-dot', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-health-dot'));

  test('each state is a named image in its own shape, colour and size', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Healthy' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Warning' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Critical' })).toBeVisible();
    const fill = (id: string, sel: string) => page.locator(`#${id} ${sel}`).evaluate((e) => getComputedStyle(e).fill);
    expect(await fill('good', 'circle')).toBe('rgb(22, 163, 74)');
    expect(await fill('warn', 'path')).toBe('rgb(245, 158, 11)');
    expect(await fill('bad', 'path')).toBe('rgb(220, 38, 38)');
    expect((await page.getByRole('img', { name: 'Warning' }).boundingBox())!.width).toBe(24);
    expect((await page.getByRole('img', { name: 'Critical' }).boundingBox())!.width).toBe(10);
  });
});
