import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-time-range-picker', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-time-range-picker'));

  const trigger = (page: Page) => page.getByRole('button', { name: /^Period/ });

  test('opens on the current preset and takes another by keyboard', async ({ page }) => {
    await trigger(page).click();
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Last 24 hours', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Last 7 days' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeHidden();
    await expect(trigger(page)).toHaveAccessibleName('Period Last 7 days');
    await expect(trigger(page)).toBeFocused();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: '7d', label: 'Last 7 days' });
    expect(await formEntries(page)).toEqual(['period=7d']);
  });

  test('Esc closes it without a change and returns focus', async ({ page }) => {
    await trigger(page).click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeHidden();
    await expect(trigger(page)).toBeFocused();
    expect(await formEntries(page)).toEqual(['period=24h']);
  });

  test('applies a custom range as an interval', async ({ page }) => {
    await trigger(page).click();
    await page.getByRole('textbox', { name: 'From' }).fill('2026-03-01T09:00');
    await page.getByRole('textbox', { name: 'To' }).fill('2026-03-02T17:30');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeHidden();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: '2026-03-01T09:00/2026-03-02T17:30' });
    expect(await formEntries(page)).toEqual(['period=2026-03-01T09:00/2026-03-02T17:30']);
  });

  test('refuses a range that ends before it starts', async ({ page }) => {
    await trigger(page).click();
    await page.getByRole('textbox', { name: 'From' }).fill('2026-03-02T09:00');
    await page.getByRole('textbox', { name: 'To' }).fill('2026-03-01T09:00');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'To' })).toHaveAttribute('aria-invalid', 'true');
    expect(await formEntries(page)).toEqual(['period=24h']);
  });
});
