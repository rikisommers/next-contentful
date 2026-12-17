import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-stepper', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-stepper'));

  test('linear: later steps are out of reach until the ones before are complete', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Details' })).toBeDisabled();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('group', { name: 'Step 2 of 4: Details' })).toBeVisible();
    await expect(page.locator('#checkout').getByRole('status')).toContainText('Step 2 of 4: Details');
    await expect(page.getByRole('button', { name: 'Cart' })).toBeEnabled();
  });

  test('the page can cancel a move and mark the step invalid', async ({ page }) => {
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('group', { name: 'Step 2 of 4: Details' })).toBeVisible();
    await expect(page.locator('#checkout pf-step[value="details"]')).toHaveAttribute('invalid', '');
    await page.getByRole('textbox', { name: 'Name' }).fill('Ana');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('group', { name: 'Step 3 of 4: Extras' })).toBeVisible();
  });

  test('Back returns, and Finish on the last step reports every step', async ({ page }) => {
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('group', { name: 'Step 1 of 4: Cart' })).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('textbox', { name: 'Name' }).fill('Ana');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('group', { name: 'Step 4 of 4: Payment' })).toBeVisible();
    await page.getByRole('button', { name: 'Place order' }).click();
    expect((await lastEvent(page, 'pf-finish')).detail).toMatchObject({ values: ['cart', 'details', 'extras', 'pay'] });
    expect((await events(page, 'pf-change')).map((e) => (e.detail as { value: string }).value)).toEqual(['details', 'cart', 'details', 'extras', 'pay']);
  });

  test('readonly shows where the process is at, with nothing to press', async ({ page }) => {
    const progress = page.locator('#progress');
    await expect(progress.getByRole('list', { name: 'Progress' }).getByRole('listitem')).toHaveCount(3);
    await expect(progress.getByRole('button')).toHaveCount(0);
    await expect(progress.locator('[aria-current="step"]')).toContainText('Details');
    await expect(progress.getByText('(complete)')).toHaveCount(1);
  });
});
