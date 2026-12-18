import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-title-subtitle', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-title-subtitle'));

  test('a title over a muted subtitle, cut to the box, whole on hover', async ({ page }) => {
    const pair = page.locator('#pair');
    const [title, subtitle] = await pair.evaluate((el) =>
      ['[part="title"]', '[part="subtitle"]'].map((s) => el.shadowRoot!.querySelector(s)!.getBoundingClientRect().y));
    expect(subtitle).toBeGreaterThan(title);
    const line = pair.locator('[part="title"]');
    await line.hover();
    await expect(line).toHaveAttribute('title', 'Office access point on floor two');
  });

  test('a slotted subtitle shows', async ({ page }) => {
    await expect(page.locator('#slotted [part="subtitle"]')).toBeVisible();
    await expect(page.locator('#slotted')).toContainText('Project');
  });

  test('a moment is a time element with the time over the date', async ({ page }) => {
    const moment = page.locator('#moment');
    await expect(moment.locator('time')).toHaveAttribute('datetime', '2026-03-04T05:06:07');
    await expect(moment.locator('[part="title"]')).toHaveText('05:06:07');
    await expect(moment.locator('[part="subtitle"]')).toContainText('2026');
  });
});
