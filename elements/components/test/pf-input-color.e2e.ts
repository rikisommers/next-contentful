import { expect, test } from '@playwright/test';
import { events, open } from './e2e';

test.describe('pf-input-color', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-input-color'));

  test('typing a hex code changes the colour; a short code becomes the full one on leaving', async ({ page }) => {
    const text = page.getByRole('textbox', { name: 'Accent' });
    await expect(text).toHaveValue('#3b82f6');
    await text.fill('#0f0');
    await text.press('Tab');
    await expect(text).toHaveValue('#00ff00');
    await text.fill('abcdef');
    await expect(text).toHaveValue('#abcdef');
    expect((await events(page, 'pf-change')).map((e) => e.detail)).toEqual([{ value: '#00ff00' }, { value: '#abcdef' }]);
    await expect(page.getByRole('button', { name: 'Pick a colour' }).or(page.getByLabel('Pick a colour')).first()).toHaveValue('#abcdef');
  });

  test('submits under its name and resets with the form', async ({ page }) => {
    const value = () => page.locator('#form').evaluate((f) => new FormData(f as HTMLFormElement).get('accent'));
    expect(await value()).toBe('#3b82f6');
    await page.getByRole('textbox', { name: 'Accent' }).fill('#123456');
    expect(await value()).toBe('#123456');
    await page.getByRole('button', { name: 'Reset' }).click();
    expect(await value()).toBe('#3b82f6');
  });

  test('grades the contrast and says so to screen readers', async ({ page }) => {
    const badge = page.locator('#text').locator('[part="contrast"]');
    await expect(badge).toHaveAttribute('data-level', 'aa');
    await expect(badge).toContainText('Contrast 14.7 to 1 for text on background, passes WCAG AA');
    await page.getByRole('textbox', { name: 'Text' }).fill('#cccccc');
    await expect(badge).toHaveAttribute('data-level', 'fail');
  });
});
