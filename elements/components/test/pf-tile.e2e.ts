import { expect, test } from '@playwright/test';
import { events, open } from './e2e';

test.describe('pf-tile', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tile'));

  // The tile has no box of its own (display: contents), so the page scrolls its content into view.
  test('marks itself in view once, when scrolled to', async ({ page }) => {
    await expect(page.locator('#far')).not.toHaveAttribute('in-view', '');
    await page.evaluate(() => document.querySelector('#far > a')!.scrollIntoView());
    await expect(page.locator('#far')).toHaveAttribute('in-view', '');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => document.querySelector('#far > a')!.scrollIntoView());
    await expect.poll(async () => (await events(page, 'pf-in-view')).length).toBe(1);
  });
});
