import { expect, test } from '@playwright/test';
import { events, open } from './e2e';

test.describe('pf-message', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-message'));

  test('shows its heading and text, and is not a live region unless the page makes it one', async ({ page }) => {
    await expect(page.locator('#note')).toContainText('Could not save');
    await expect(page.locator('#note')).toContainText('Try again.');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('the close button hides it', async ({ page }) => {
    await page.locator('#note').getByRole('button', { name: 'Dismiss message' }).click();
    await expect(page.locator('#note')).toBeHidden();
    expect(await events(page, 'pf-close')).toHaveLength(1);
  });

  test('a cancelled close keeps it', async ({ page }) => {
    await page.locator('#kept').getByRole('button', { name: 'Dismiss message' }).click();
    await expect(page.locator('#kept')).toBeVisible();
  });

  test('content shows before the slotted text, with its heading and actions', async ({ page }) => {
    const msg = page.locator('#scripted');
    await expect(msg).toContainText('Set as an attribute.');
    await expect(msg.locator('[part="content"]')).toHaveText('Set as an attribute.');
    await page.locator('#scripted').evaluate((el) => { (el as HTMLElement & { content: string }).content = 'Changed'; });
    await expect(msg.locator('[part="content"]')).toHaveText('Changed');
    await expect(page.getByRole('link', { name: 'More' })).toBeVisible();
  });
});
