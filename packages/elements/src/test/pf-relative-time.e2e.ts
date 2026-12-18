import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-relative-time', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-relative-time'));

  test('shows a recent date relative to now, with the full date as its title', async ({ page }) => {
    const time = page.locator('#recent [part="time"]');
    await expect(time).toHaveText('2 minutes ago');
    await expect(time).toHaveAttribute('title', /\d/);
  });

  test('past its threshold it shows the date', async ({ page }) => {
    await expect(page.locator('#old [part="time"]')).toHaveText(/2020/);
  });

  test('stays current as time passes', async ({ page }) => {
    await page.clock.install({ time: new Date() });
    await page.reload();
    await page.waitForFunction(() => customElements.get('pf-relative-time'));
    await expect(page.locator('#recent [part="time"]')).toHaveText('2 minutes ago');
    await page.clock.fastForward('05:00');
    await expect(page.locator('#recent [part="time"]')).toHaveText('7 minutes ago');
  });
});

test.describe('pf-relative-time, more', () => {
  test('epoch milliseconds from script, refreshed on its pinned interval', async ({ page }) => {
    await open(page, 'pf-relative-time');
    const time = page.locator('#pinned time');
    await expect(time).toHaveText('now');
    // 45 s from the date it says a minute; the default would refresh only after 15 s, the pinned
    // interval every second, so the change shows within about 5 s.
    await expect(time).toHaveText('1 minute ago', { timeout: 8_000 });
  });
});
