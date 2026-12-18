import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-status-bar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-status-bar'));

  test('segments share the width by percentage; each is a named image with a tooltip over it on hover', async ({ page }) => {
    const bar = page.getByRole('group', { name: 'Devices' });
    const online = bar.getByRole('img', { name: 'Online: 60%' });
    const offline = bar.getByRole('img', { name: 'Offline: 12 devices' });
    const width = (await bar.boundingBox())!.width;
    expect(Math.round((await online.boundingBox())!.width)).toBe(Math.round(width * 0.6));
    expect(Math.round((await bar.boundingBox())!.height)).toBe(16);
    await offline.hover();
    const tip = page.locator('#devices [part="tooltip"]');
    await expect(tip).toHaveText('Offline: 12 devices');
    const t = (await tip.boundingBox())!;
    const o = (await offline.boundingBox())!;
    expect(Math.abs(t.x + t.width / 2 - (o.x + o.width / 2))).toBeLessThan(2);
    expect(t.y + t.height).toBeLessThanOrEqual(o.y);
  });

  test('summary mode lists every segment; values inside in a readable ink; focus shows the summary', async ({ page }) => {
    const bar = page.getByRole('group', { name: 'Storage' });
    const used = bar.getByRole('img', { name: 'Used: 70%' });
    await expect(used).toContainText('Used: 70%');
    expect(await used.evaluate((s) => getComputedStyle(s).color)).toBe('rgb(255, 255, 255)');
    expect(await bar.getByRole('img', { name: 'Free: 30%' }).evaluate((s) => getComputedStyle(s).color)).toBe('rgb(17, 17, 17)');
    await used.hover();
    await expect(page.locator('#summary [part="tooltip"] div')).toHaveCount(2);
    await page.mouse.move(0, 600);
    await expect(page.locator('#summary [part="tooltip"]')).toHaveCount(0);
    await bar.focus();
    await expect(page.locator('#summary [part="tooltip"] div')).toHaveCount(2);
  });
});
