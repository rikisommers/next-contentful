import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-section-nav', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-section-nav'));

  // The links sit in a panel that opens on hover or focus, so they are found by their href.
  const link = (page: Page, name: string) => page.locator(`pf-section-nav a[href="#${name.toLowerCase()}"]`);

  test('marks the section passing the line as the page scrolls', async ({ page }) => {
    await expect(link(page, 'One')).toHaveAttribute('aria-current', 'location');
    await page.evaluate(() => document.getElementById('two')!.scrollIntoView());
    await expect(link(page, 'Two')).toHaveAttribute('aria-current', 'location');
    await expect(link(page, 'One')).not.toHaveAttribute('aria-current', 'location');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ id: 'two' });
  });

  test('its links are reachable by keyboard and go to their section', async ({ page }) => {
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Sections' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(link(page, 'Three')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(link(page, 'Three')).toHaveAttribute('aria-current', 'location');
  });
});
