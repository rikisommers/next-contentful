import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-input-number', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-input-number'));

  test('the buttons step within min and max', async ({ page }) => {
    const seats = page.getByRole('spinbutton', { name: 'Seats' });
    await page.getByRole('button', { name: 'Increase' }).click();
    await expect(seats).toHaveValue('10');
    await expect(page.getByRole('button', { name: 'Increase' })).toBeDisabled();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 10 });
    await page.getByRole('button', { name: 'Decrease' }).click();
    await expect(seats).toHaveValue('9');
  });

  test('a typed value is rounded and kept in range when the field is left', async ({ page }) => {
    const rate = page.getByRole('spinbutton', { name: 'Rate' });
    await rate.fill('3.46');
    await rate.blur();
    await expect(rate).toHaveValue('3.5');
    const seats = page.getByRole('spinbutton', { name: 'Seats' });
    await seats.fill('40');
    await seats.blur();
    await expect(seats).toHaveValue('10');
    expect(await formEntries(page)).toEqual(['seats=10', 'rate=3.5']);
  });

  test('arrow keys step the field', async ({ page }) => {
    const seats = page.getByRole('spinbutton', { name: 'Seats' });
    await seats.focus();
    await page.keyboard.press('ArrowDown');
    await expect(seats).toHaveValue('8');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 8 });
  });
});
