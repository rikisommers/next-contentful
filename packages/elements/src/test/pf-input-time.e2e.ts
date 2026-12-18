import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-input-time', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-input-time'));

  test('a time fires pf-change, normalised, and submits', async ({ page }) => {
    await page.getByLabel('Opens').fill('09:30');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: '09:30' });
    expect(await formEntries(page)).toEqual(['opens=09:30']);
  });

  test('a time outside the range shows an error once the field is left', async ({ page }) => {
    await page.getByLabel('Opens').fill('19:00');
    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(page.getByRole('alert')).toHaveText('Choose a time at or before 18:30.');
  });
});
