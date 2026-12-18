import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-radio-group', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-radio-group'));

  test('a labelled radiogroup; its value is chosen and submitted', async ({ page }) => {
    await expect(page.getByRole('radiogroup', { name: 'Plan' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Team' })).toBeChecked();
    expect(await formEntries(page)).toEqual(['plan=team', 'size=m']);
  });

  test('Tab stops on the chosen radio; arrows choose the next, skipping disabled ones, and wrap', async ({ page }) => {
    await page.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Team' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Business' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Business' })).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'business' });
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Solo' })).toBeChecked();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('radio', { name: 'Business' })).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeFocused();
  });

  test('clicking chooses; a read-only group keeps its choice', async ({ page }) => {
    await page.getByText('Solo').click();
    await expect(page.getByRole('radio', { name: 'Solo' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Team' })).not.toBeChecked();
    await page.getByText('Small').click();
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked();
    await page.getByRole('radio', { name: 'Medium' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Small' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked();
    expect(await formEntries(page)).toEqual(['plan=solo', 'size=m']);
  });

  test('reset restores the first choice', async ({ page }) => {
    await page.getByText('Solo').click();
    await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).reset());
    await expect(page.getByRole('radio', { name: 'Team' })).toBeChecked();
  });
});
