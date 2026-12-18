import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-checkbox-group', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-checkbox-group'));

  test('is a labelled group whose value checks the boxes and submits each', async ({ page }) => {
    await expect(page.getByRole('group', { name: 'Toppings' })).toHaveAccessibleDescription('Pick any');
    await expect(page.getByRole('checkbox', { name: 'Cheese' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Medium' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Large' })).toBeDisabled();
    expect(await formEntries(page)).toEqual(['toppings=cheese', 'sizes=m']);
  });

  test('checking boxes fires one pf-change with the values in the boxes’ order', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Basil' }).check();
    await page.getByRole('checkbox', { name: 'Olives' }).check();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: ['cheese', 'olives', 'basil'] });
    expect(await page.evaluate(() => new Promise((resolve) => {
      let outside = 0;
      document.body.addEventListener('pf-change', () => outside++);
      (document.querySelector('pf-checkbox[value="olives"]') as HTMLElement).shadowRoot!.querySelector('input')!.click();
      setTimeout(() => resolve(outside), 50);
    }))).toBe(1);
    // The recorder listens in the capture phase, so it also sees the boxes' own events; outside the group only its own arrive (above).
    expect((await events(page, 'pf-change')).filter((e) => e.target === 'toppings')).toHaveLength(3); // two checks, and the uncheck above
    await page.getByRole('checkbox', { name: 'Small' }).check();
    expect(await formEntries(page)).toEqual(['toppings=cheese', 'toppings=basil', 'sizes=s', 'sizes=m']);
  });

  test('required: invalid while none is checked; reset restores the first value', async ({ page }) => {
    const valid = () => page.evaluate(() => (document.getElementById('form') as HTMLFormElement).checkValidity());
    await page.getByRole('checkbox', { name: 'Cheese' }).uncheck();
    expect(await valid()).toBe(false);
    await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).reset());
    await expect(page.getByRole('checkbox', { name: 'Cheese' })).toBeChecked();
    expect(await valid()).toBe(true);
  });

  test('disabling the group disables every box, and re-enabling keeps a box’s own disabled', async ({ page }) => {
    await page.evaluate(() => { (document.getElementById('data') as HTMLElement & { disabled: boolean }).disabled = true; });
    await expect(page.getByRole('checkbox', { name: 'Small' })).toBeDisabled();
    await page.evaluate(() => { (document.getElementById('data') as HTMLElement & { disabled: boolean }).disabled = false; });
    await expect(page.getByRole('checkbox', { name: 'Small' })).toBeEnabled();
    await expect(page.getByRole('checkbox', { name: 'Large' })).toBeDisabled();
  });
});
