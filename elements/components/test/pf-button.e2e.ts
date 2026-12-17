import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-button', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-button'));

  const clicks = (page: Page) => page.evaluate(() => (window as unknown as { clicks: number }).clicks);

  test('a button: clicks, Enter and Space all press it', async ({ page }) => {
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('button', { name: 'Save' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(await clicks(page)).toBe(3);
  });

  test('disabled: cannot be pressed or focused', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Off' })).toBeDisabled();
    await page.getByRole('button', { name: 'Off' }).click({ force: true });
    expect(await clicks(page)).toBe(0);
  });

  test('a link: a real link that the browser follows', async ({ page }) => {
    await page.getByRole('link', { name: 'Go' }).click();
    await expect(page).toHaveURL(/#done$/);
  });

  test('a router link: fires a cancelable pf-navigate instead of loading the page', async ({ page }) => {
    const url = page.url();
    await page.getByRole('link', { name: 'Route' }).click();
    expect(await page.evaluate(() => (window as unknown as { navigated: unknown }).navigated)).toBeTruthy();
    expect(page.url()).toBe(url);
  });

  test('type="submit" submits its form', async ({ page }) => {
    await page.getByRole('button', { name: 'Submit' }).click();
    expect(await page.evaluate(() => (window as unknown as { submitted: boolean }).submitted)).toBe(true);
  });
});
