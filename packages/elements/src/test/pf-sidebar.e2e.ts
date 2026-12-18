import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-sidebar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-sidebar'));

  const nav = (page: Page) => page.getByRole('navigation', { name: 'Docs' });
  const pageTrigger = (page: Page) => page.locator('pf-sidebar-trigger').getByRole('button', { name: 'Docs' });

  test('a trigger in the page collapses it to an icon rail and opens it again', async ({ page }) => {
    const open = (await nav(page).boundingBox())!.width;
    await pageTrigger(page).click();
    await expect(pageTrigger(page)).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(async () => (await nav(page).boundingBox())!.width).toBeLessThan(open / 2);
    expect((await lastEvent(page, 'pf-toggle')).detail).toMatchObject({ open: false });
    await pageTrigger(page).click();
    await expect(pageTrigger(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('its links are reachable by keyboard and the active one is current', async ({ page }) => {
    // The items are slotted into the sidebar's navigation, so they are found from the page.
    await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: 'Start' }).focus();
    // Then the submenu's summary, then its first link.
    await page.keyboard.press('Tab');
    await expect(page.locator('pf-sidebar-submenu summary')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Colour' })).toBeFocused();
  });

  test('the resize handle changes its width by keys', async ({ page }) => {
    const handle = page.getByRole('separator', { name: 'Resize Docs' });
    const before = (await nav(page).boundingBox())!.width;
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await nav(page).boundingBox())!.width).toBeGreaterThan(before);
    expect(((await lastEvent(page, 'pf-resize')).detail as { width: number }).width).toBeGreaterThan(before);
  });
});
