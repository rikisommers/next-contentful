import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-slider', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-slider'));

  test('keys move it by its step, to its ends, and it submits its value', async ({ page }) => {
    const slider = page.getByRole('slider', { name: 'Volume' });
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveValue('45');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: 45 });
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('100');
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue('0');
    expect(await formEntries(page)).toEqual(['volume=0']);
  });

  test('a click on the track moves it there', async ({ page }) => {
    const slider = page.getByRole('slider', { name: 'Volume' });
    const box = (await slider.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
    const value = Number(await slider.inputValue());
    expect(value).toBeGreaterThanOrEqual(70);
    expect(value).toBeLessThanOrEqual(90);
  });

  test('disabled: does not move', async ({ page }) => {
    const slider = page.getByRole('slider', { name: 'Locked' });
    await expect(slider).toBeDisabled();
    await slider.click({ force: true });
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveValue('10');
    expect(await events(page, 'pf-change')).toHaveLength(0);
  });
});

test.describe('pf-slider, as a form field', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-slider'));

  test('the number field types a value; out of range it is clamped when left', async ({ page }) => {
    const field = page.getByRole('spinbutton', { name: 'Opacity' });
    const range = page.getByRole('slider', { name: 'Opacity' });
    await field.fill('40');
    await expect(range).toHaveValue('40');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 40 });
    await field.fill('90');
    await field.press('Tab');
    await expect(field).toHaveValue('50');
    await expect(range).toHaveValue('50');
    await range.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(field).toHaveValue('40');
  });

  test('min and max sit under the ends, with a tick per step, and the hint describes it', async ({ page }) => {
    const minmax = page.locator('#typed [part="minmax"]');
    await expect(minmax).toHaveText('050');
    const ticks = (await page.locator('#typed [part="ticks"]').boundingBox())!;
    const track = (await page.locator('#typed [part="input"]').boundingBox())!;
    expect(ticks.y).toBeGreaterThan(track.y);
    await expect(page.getByRole('slider', { name: 'Opacity' })).toHaveAccessibleDescription('From 0 to 50');
  });

  test('readonly: keys do not change it', async ({ page }) => {
    const range = page.getByRole('slider', { name: 'Fixed' });
    await range.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await expect(range).toHaveValue('30');
    expect(await events(page, 'pf-change')).toHaveLength(0);
  });

  test('invalid: the error describes it, and the info button shows its tooltip', async ({ page }) => {
    const range = page.getByRole('slider', { name: 'Budget' });
    await expect(range).toHaveAttribute('aria-invalid', 'true');
    await expect(range).toHaveAccessibleDescription('Over budget');
    await page.getByRole('button', { name: 'More information' }).focus();
    await expect(page.getByText('The most this can be')).toBeVisible();
  });
});

