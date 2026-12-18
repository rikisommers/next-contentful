import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-gauge', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-gauge'));

  test('the gauge is a named meter at its preset height, its value arc in the status colour, its tooltip on hover', async ({ page }) => {
    const meter = page.getByRole('meter', { name: 'CPU' });
    await expect(meter).toHaveAttribute('aria-valuetext', '72 %, Warning');
    expect(Math.round((await page.locator('#cpu').boundingBox())!.height)).toBe(220);
    const arc = page.locator('#cpu [part="value"]');
    expect(await arc.evaluate((p) => getComputedStyle(p).fill)).toBe('rgb(245, 158, 11)');
    // The value arc ends past the middle: 72% of the way round from the left.
    const track = (await page.locator('#cpu [part="track"]').boundingBox())!;
    const value = (await arc.boundingBox())!;
    expect(value.x).toBeCloseTo(track.x, 0);
    expect(value.x + value.width).toBeGreaterThan(track.x + track.width * 0.6);
    await expect(page.locator('#cpu [part="zones"] path')).toHaveCount(3);
    const tip = page.locator('#cpu [part="tooltip"]');
    await expect(tip).toHaveCSS('opacity', '0');
    await meter.hover();
    await expect(tip).toHaveCSS('opacity', '1');
    await expect(tip).toContainText('Warning');
  });

});
