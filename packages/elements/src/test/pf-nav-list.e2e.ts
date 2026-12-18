import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-nav-list', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-nav-list'));

  test('one Tab stop on the current row; arrows move and select, skipping disabled rows', async ({ page }) => {
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    const main = page.getByRole('button', { name: /Main/ });
    await expect(main).toBeFocused();
    await expect(main).toHaveAttribute('aria-current', 'true');
    await page.keyboard.press('ArrowDown');
    const savings = page.getByRole('button', { name: /^Savings/ });
    await expect(savings).toBeFocused();
    await expect(savings).toHaveAttribute('aria-current', 'true');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: 'savings' });
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: /Travel/ })).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');
    await expect(main).toBeFocused();
    expect(await events(page, 'pf-change')).toHaveLength(3);
  });

  test('Tab goes from the row to its badge and info button, then out', async ({ page }) => {
    await page.getByRole('button', { name: /^Savings/ }).click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'More about Savings' })).toBeFocused();
    await expect(page.getByText('Two new deposits')).toBeHidden();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByText('Two new deposits')).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('the info button fires pf-info without selecting the row', async ({ page }) => {
    await page.getByRole('button', { name: 'More about Savings' }).click();
    expect((await lastEvent(page, 'pf-info')).detail).toMatchObject({ value: 'savings' });
    expect(await events(page, 'pf-change')).toHaveLength(0);
    await expect(page.getByRole('button', { name: /Main/ })).toHaveAttribute('aria-current', 'true');
  });

  test('a row tooltip shows on hover; header, icon and trailing content render, options do not', async ({ page }) => {
    await page.getByRole('button', { name: /Travel/ }).hover();
    await expect(page.getByText('Used abroad')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Accounts' })).toBeVisible();
    await expect(page.getByText('Choose an account to see its details.')).toBeVisible();
    const icon = (await page.locator('svg[slot="icon-main"]').boundingBox())!;
    const label = (await page.locator('#accounts').locator('[part="label"]').first().boundingBox())!;
    expect(icon.x).toBeLessThan(label.x);
    expect(await page.locator('#accounts option').first().boundingBox()).toBeNull();
  });
});
