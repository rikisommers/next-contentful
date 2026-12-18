import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-icon', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-icon'));

  test('draws in the text colour at its size; only a labelled icon is an image', async ({ page }) => {
    const plain = page.locator('#plain svg');
    expect((await plain.boundingBox())!.width).toBe(16);
    expect(await page.locator('#plain path').evaluate((p) => getComputedStyle(p).stroke)).toBe('rgb(0, 128, 0)');
    await expect(page.getByRole('img')).toHaveCount(1);
    const named = page.getByRole('img', { name: 'Warning' });
    expect((await named.boundingBox())!.width).toBe(24);
    expect((await page.locator('#preset svg').boundingBox())!.width).toBe(24);
  });

  test('an icon registered later arrives', async ({ page }) => {
    await expect(page.locator('#later svg')).toHaveCount(0);
    await page.evaluate(() => (window as unknown as { registerLater: () => void }).registerLater());
    await expect(page.locator('#later svg')).toHaveCount(1);
    expect((await page.locator('#later svg').boundingBox())!.width).toBe(20);
  });
});
