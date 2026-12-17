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
