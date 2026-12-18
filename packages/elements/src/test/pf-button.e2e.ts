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

test.describe('pf-button, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-button'));

  test('in progress: busy with a spinner, keeps its name and width, ignores presses until the spinner goes', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Upload' });
    const width = (await button.boundingBox())!.width;
    await button.click();
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#busy [part="spinner"]')).toBeVisible();
    expect(Math.round((await button.boundingBox())!.width)).toBe(Math.round(width));
    await button.press('Enter');
    expect(await page.evaluate(() => (window as unknown as { uploads: number }).uploads)).toBe(1);
    // The work ends after 100 ms; the spinner holds for the rest of the 300.
    await expect(button).not.toHaveAttribute('aria-busy', 'true');
    await button.click();
    expect(await page.evaluate(() => (window as unknown as { uploads: number }).uploads)).toBe(2);
  });

  test('destructive is red, and outline draws its border in the variant colour on a clear background', async ({ page }) => {
    const solid = page.getByRole('button', { name: 'Delete', exact: true });
    const outline = page.getByRole('button', { name: 'Delete draft' });
    expect(await solid.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(220, 38, 38)');
    const style = await outline.evaluate((b) => { const c = getComputedStyle(b); return [c.backgroundColor, c.color, c.boxShadow]; });
    expect(style[0]).toBe('rgba(0, 0, 0, 0)');
    expect(style[1]).toBe('rgb(220, 38, 38)');
    expect(style[2]).toContain('rgb(220, 38, 38)');
  });
});
