import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-tabs', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tabs'));

  test('draws a tab per panel and shows the active panel', async ({ page }) => {
    await expect(page.getByRole('tablist', { name: 'Breakpoint' })).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(4);
    await expect(page.getByRole('tab', { name: 'Small' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Small panel')).toBeVisible();
    await expect(page.getByText('Medium panel')).toBeHidden();
  });

  test('a click selects a tab and fires pf-change', async ({ page }) => {
    await page.getByRole('tab', { name: 'Medium' }).click();
    await expect(page.getByRole('tab', { name: 'Medium' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Medium panel')).toBeVisible();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: 'md' });
  });

  test('arrows, Home and End move between tabs, skipping disabled ones', async ({ page }) => {
    await page.getByRole('tab', { name: 'Small' }).click();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Medium' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Large', exact: true })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'Small' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Large', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Large panel')).toBeVisible();
  });

  test('a disabled tab cannot be selected', async ({ page }) => {
    await page.getByRole('tab', { name: 'Extra large' }).click({ force: true });
    await expect(page.getByRole('tab', { name: 'Small' })).toHaveAttribute('aria-selected', 'true');
  });
});
