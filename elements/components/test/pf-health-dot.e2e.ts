import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-health-dot', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-health-dot'));

  test('each state is a named image in its own shape, colour and size', async ({ page }) => {
    const dots = page.locator('body > p');
    await expect(dots.getByRole('img', { name: 'Healthy' })).toBeVisible();
    await expect(dots.getByRole('img', { name: 'Warning' })).toBeVisible();
    await expect(dots.getByRole('img', { name: 'Critical' })).toBeVisible();
    await expect(dots.getByRole('img', { name: 'Disabled' })).toBeVisible();
    const fill = (id: string, sel: string) => page.locator(`#${id} ${sel}`).evaluate((e) => getComputedStyle(e).fill);
    expect(await fill('good', 'circle')).toBe('rgb(22, 163, 74)');
    expect(await fill('warn', 'path')).toBe('rgb(245, 158, 11)');
    expect(await fill('bad', 'path')).toBe('rgb(220, 38, 38)');
    expect((await dots.getByRole('img', { name: 'Warning' }).boundingBox())!.width).toBe(24);
    expect((await dots.getByRole('img', { name: 'Critical' }).boundingBox())!.width).toBe(10);
  });

  test('a bar runs down the left edge of its table cell, named by its state', async ({ page }) => {
    const devices = page.locator('#devices');
    const bar = devices.getByRole('img', { name: 'Critical' });
    await expect(bar).toBeVisible();
    const cell = devices.getByRole('cell', { name: /Gateway/ });
    const [b, c] = [(await bar.boundingBox())!, (await cell.boundingBox())!];
    expect(Math.round(b.width)).toBe(8);
    expect(Math.abs(b.x - c.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.height - c.height)).toBeLessThanOrEqual(2);
  });
});
