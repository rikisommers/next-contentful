import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-chip', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-chip'));

  test('the group is a named list counting every chip', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Skills' });
    await expect(list).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveCount(5);
  });

  test('a linked chip is a link; a toggle chip is a pressed button with the keyboard', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Lit' })).toHaveAttribute('href', '#lit');
    const toggle = page.getByRole('button', { name: 'Open issues' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ selected: true });
    await expect(page.getByRole('button', { name: 'Archived' })).toBeDisabled();
  });
});
