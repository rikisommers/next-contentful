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
    await page.getByRole('form', { name: 'Custom range' }).getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeHidden();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: '2026-03-01T09:00/2026-03-02T17:30' });
    expect(await formEntries(page)).toEqual(['period=2026-03-01T09:00/2026-03-02T17:30']);
  });

  test('refuses a range that ends before it starts', async ({ page }) => {
    await trigger(page).click();
    await page.getByRole('textbox', { name: 'From' }).fill('2026-03-02T09:00');
    await page.getByRole('textbox', { name: 'To' }).fill('2026-03-01T09:00');
    await page.getByRole('form', { name: 'Custom range' }).getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('dialog', { name: 'Period' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'To' })).toHaveAttribute('aria-invalid', 'true');
    expect(await formEntries(page)).toEqual(['period=24h']);
  });

  test('a typed relative range: refused past the minimum date, taken within it', async ({ page }) => {
    await trigger(page).click();
    const last = page.getByRole('form', { name: 'Last' });
    await last.getByRole('spinbutton', { name: 'Amount' }).fill('2');
    await last.getByRole('combobox', { name: 'Unit' }).selectOption('y');
    await last.getByRole('button', { name: 'Apply' }).click();
    await expect(last.getByText(/The start can't be before/)).toBeVisible();
    await expect(last.getByRole('spinbutton', { name: 'Amount' })).toBeFocused();
    await last.getByRole('combobox', { name: 'Unit' }).selectOption('w');
    await page.keyboard.press('Enter');
    await expect(trigger(page)).toHaveAccessibleName('Period Last 2 weeks');
    expect(await formEntries(page)).toEqual(['period=2w']);
  });

  test('a custom range that ends now', async ({ page }) => {
    await trigger(page).click();
    const custom = page.getByRole('form', { name: 'Custom range' });
    await custom.getByLabel('From', { exact: true }).fill('2026-12-01T08:00');
    await custom.getByLabel('End is now').check();
    await expect(custom.getByLabel('To', { exact: true })).toBeDisabled();
    await custom.getByRole('button', { name: 'Apply' }).click();
    expect(await formEntries(page)).toEqual(['period=2026-12-01T08:00/now']);
    await expect(trigger(page)).toHaveAccessibleName(/– Now$/);
  });

  test('the buttons variant: presets in a row; the custom button opens whole days only', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Window' });
    await group.getByRole('button', { name: 'Last 6 hours' }).click();
    await expect(group.getByRole('button', { name: 'Last 6 hours' })).toHaveAttribute('aria-pressed', 'true');
    await group.getByRole('button', { name: 'Custom range' }).click();
    const dialog = page.getByRole('dialog', { name: 'Window' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Last 15 minutes' })).toHaveCount(0);
    await expect(dialog.getByLabel('From', { exact: true })).toBeFocused();
    await expect(dialog.getByLabel('From', { exact: true })).toHaveAttribute('type', 'date');
    await dialog.getByLabel('From', { exact: true }).fill('2026-12-01');
    await dialog.getByLabel('To', { exact: true }).fill('2026-12-03');
    await dialog.getByRole('button', { name: 'Apply' }).click();
    await expect(group.getByRole('button', { name: /^Custom range: Dec 1/ })).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('#buttons').evaluate((el) => (el as unknown as { value: string }).value)).toBe('2026-12-01/2026-12-03');
  });
});
