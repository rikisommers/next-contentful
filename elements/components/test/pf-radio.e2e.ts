import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-radio', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-radio'));

  test('choosing it fires pf-change with its value; its hint describes it', async ({ page }) => {
    await page.getByText('Option A').click();
    await expect(page.getByRole('radio', { name: 'Option A' })).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'a', checked: true });
    await expect(page.getByRole('radio', { name: 'Option A' })).toHaveAccessibleDescription('The first');
  });

  test('a read-only radio can’t be chosen', async ({ page }) => {
    await page.getByText('Option B').click();
    await expect(page.getByRole('radio', { name: 'Option B' })).not.toBeChecked();
    expect(await events(page, 'pf-change')).toHaveLength(0);
  });
});
