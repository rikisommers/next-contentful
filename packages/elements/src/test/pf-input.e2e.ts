import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-input', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-input'));

  test('typing fires pf-change and the form submits the text', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'Ada' });
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
    expect(await formEntries(page)).toEqual(['name=Ada', 'email=ada@example.com']);
  });

  test('the form sees required and email errors', async ({ page }) => {
    const valid = () => page.evaluate(() => (document.getElementById('form') as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(false);
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    await page.getByRole('textbox', { name: 'Email' }).fill('not an email');
    expect(await valid()).toBe(false);
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
    expect(await valid()).toBe(true);
  });

  test('the clear button empties the field and keeps focus in it', async ({ page }) => {
    const name = page.getByRole('textbox', { name: 'Name' });
    await name.fill('Ada');
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(name).toHaveValue('');
    await expect(name).toBeFocused();
  });

  test('the hint describes the field and the info button shows its tooltip', async ({ page }) => {
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('We never share it');
    await page.getByRole('button', { name: 'More information' }).focus();
    await expect(page.getByText('As on your passport')).toBeVisible();
  });

  test('a form reset restores the first value', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).reset());
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
  });
});
