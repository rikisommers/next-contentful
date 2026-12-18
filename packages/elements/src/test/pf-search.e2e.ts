import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-search', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-search'));

  test('fires one pf-search after typing stops, and submits its text', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search' }).pressSequentially('lit', { delay: 20 });
    expect((await lastEvent(page, 'pf-search')).detail).toMatchObject({ value: 'lit' });
    expect(await events(page, 'pf-search')).toHaveLength(1);
    expect(await formEntries(page)).toEqual(['q=lit']);
  });

  test('the clear button empties it and returns focus to the field', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search' }).fill('lit');
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    await expect(page.getByRole('searchbox', { name: 'Search' })).toBeFocused();
    expect((await lastEvent(page, 'pf-search')).detail).toMatchObject({ value: '' });
  });

  test('Esc clears it', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Search' }).fill('lit');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
  });
});

test.describe('pf-search, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-search'));

  test('hint text describes the field; the info button shows its tooltip on focus', async ({ page }) => {
    const field = page.getByRole('searchbox', { name: 'Find work' });
    await expect(field).toHaveAccessibleDescription('Names or tags');
    await field.focus();
    await page.keyboard.press('Tab');
    const info = page.getByRole('button', { name: 'More information' });
    await expect(info).toBeFocused();
    await expect(page.locator('#help [part="tooltip"]')).toBeVisible();
    await expect(info).toHaveAccessibleDescription('Searches published work only');
  });
});
