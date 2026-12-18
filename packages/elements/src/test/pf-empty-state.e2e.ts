import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-empty-state', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-empty-state'));

  test('a heading at the level asked for, the text and its actions; the picture is decorative', async ({ page }) => {
    const empty = page.locator('#empty');
    await expect(empty.getByRole('heading', { level: 2, name: 'No matches' })).toBeVisible();
    await expect(empty.getByText('Try fewer filters.')).toBeVisible();
    await expect(empty.getByRole('button', { name: 'Clear filters' })).toBeVisible();
    await expect(empty.locator('[part="picture"]')).toHaveAttribute('aria-hidden', 'true');
  });

  test('loading is announced as a status', async ({ page }) => {
    await expect(page.locator('#loading').getByRole('status')).toHaveText('Loading projects');
  });

  test('xs puts the picture beside the text', async ({ page }) => {
    const [picture, text] = await page.locator('#row').evaluate((el) =>
      ['[part="picture"]', '.text'].map((s) => el.shadowRoot!.querySelector(s)!.getBoundingClientRect()));
    expect(text.x).toBeGreaterThan(picture.x + picture.width - 1);
  });
});
