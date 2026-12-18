import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-button-group', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-button-group'));

  test('one choice: a radio group with one Tab stop; arrows move and choose, skipping disabled', async ({ page }) => {
    const group = page.getByRole('radiogroup', { name: 'View' });
    await expect(group).toHaveAccessibleDescription('How results are laid out');
    await expect(group.getByRole('radio', { name: 'Grid' })).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(group.getByRole('radio', { name: 'Grid' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('radio', { name: 'Table' })).toBeFocused();
    await expect(group.getByRole('radio', { name: 'Table' })).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'table', values: ['table'], index: 3 });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('group', { name: 'Style' }).getByRole('button', { name: 'Bold' })).toBeFocused();
  });

  test('multiple: each toggle button is a Tab stop and presses on and off', async ({ page }) => {
    const style = page.getByRole('group', { name: 'Style' });
    const italic = style.getByRole('button', { name: 'Italic' });
    await expect(style.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
    await italic.click();
    await expect(italic).toHaveAttribute('aria-pressed', 'true');
    await italic.press('Space');
    await expect(italic).toHaveAttribute('aria-pressed', 'false');
    expect((await events(page, 'pf-change')).map((e) => e.detail)).toEqual([
      { value: 'i', values: ['b', 'i'], index: 1 },
      { value: 'i', values: ['b'], index: 1 },
    ]);
  });

  test('the switch and the groups submit with their form', async ({ page }) => {
    await page.getByRole('radiogroup', { name: 'Notifications' }).getByRole('radio', { name: 'On' }).click();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ checked: true });
    await page.getByRole('group', { name: 'Style' }).getByRole('button', { name: 'Underline' }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { submitted?: string[][] }).submitted)).toEqual([
      ['view', 'grid'],
      ['style', 'b'],
      ['style', 'u'],
      ['notify', 'on'],
    ]);
  });
});
