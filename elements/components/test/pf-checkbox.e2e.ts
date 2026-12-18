import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-checkbox', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-checkbox'));

  test('clicking the label checks it, fires pf-change and submits its value', async ({ page }) => {
    const valid = () => page.evaluate(() => (document.getElementById('form') as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(false);
    await page.getByText('I agree to the terms').click();
    await expect(page.getByRole('checkbox', { name: 'I agree to the terms' })).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ checked: true, value: 'yes' });
    expect(await formEntries(page)).toEqual(['terms=yes']);
    expect(await valid()).toBe(true);
    await expect(page.getByRole('checkbox', { name: 'I agree to the terms' })).toHaveAccessibleDescription('You can read them first');
  });

  test('Space toggles it, and a click clears the mixed state', async ({ page }) => {
    const mixed = page.getByRole('checkbox', { name: 'All files' });
    await expect(mixed).toHaveJSProperty('indeterminate', true);
    await mixed.focus();
    await page.keyboard.press('Space');
    await expect(mixed).toBeChecked();
    await expect(mixed).toHaveJSProperty('indeterminate', false);
  });

  test('a form reset unchecks it', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'I agree to the terms' }).check();
    await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).reset());
    await expect(page.getByRole('checkbox', { name: 'I agree to the terms' })).not.toBeChecked();
  });
});
