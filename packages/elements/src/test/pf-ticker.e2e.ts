import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-ticker', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-ticker'));

  test('the text is read once; the moving copies are hidden from screen readers', async ({ page }) => {
    const tree = await page.locator('#news').ariaSnapshot();
    expect(tree.match(/Breaking news/g)).toHaveLength(1);
  });

  test('its button pauses and resumes the scrolling', async ({ page }) => {
    const pause = page.getByRole('button', { name: 'Pause scrolling text' });
    await pause.click();
    await expect(page.locator('#news')).toHaveAttribute('paused', '');
    expect((await lastEvent(page, 'pf-toggle')).detail).toMatchObject({ paused: true });
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#news')).not.toHaveAttribute('paused', '');
  });
});
