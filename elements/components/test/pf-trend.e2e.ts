import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-trend', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-trend'));

  test('the trend tile says its value and change, and fills its height with the sparkline', async ({ page }) => {
    const tile = page.getByRole('group', { name: 'p95 latency' });
    await expect(tile).toContainText('182ms');
    await expect(page.locator('#latency [part="delta"]')).toHaveText('+62ms');
    expect(await page.locator('#latency [part="delta"]').evaluate((d) => getComputedStyle(d).color)).toBe('rgb(185, 28, 28)');
    const box = (await page.locator('#latency').boundingBox())!;
    const spark = (await page.locator('#latency [part="sparkline"]').boundingBox())!;
    expect(Math.round(box.height)).toBe(160);
    expect(Math.round(spark.y + spark.height)).toBe(Math.round(box.y + box.height));
  });
});
