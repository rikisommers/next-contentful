import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-toggle-switch', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-toggle-switch'));

  test('a labelled switch that Space and clicks toggle, submitting while on', async ({ page }) => {
    const wifi = page.getByRole('switch', { name: 'Wi-Fi' });
    await expect(wifi).toHaveAccessibleDescription('Joins known networks');
    await wifi.focus();
    await page.keyboard.press('Space');
    await expect(wifi).toBeChecked();
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ checked: true });
    await page.getByText('Dark mode').click();
    await expect(page.getByRole('switch', { name: 'Dark mode' })).not.toBeChecked();
    expect(await formEntries(page)).toEqual(['wifi=on']);
  });

  test('the label can sit after the switch', async ({ page }) => {
    const box = async (sel: string) => page.locator(sel).evaluate((el) => {
      const root = el.shadowRoot!;
      return [root.querySelector('.switch')!.getBoundingClientRect().x, root.querySelector('.label')!.getBoundingClientRect().x];
    });
    const [switchX, labelX] = await box('#dark');
    expect(switchX).toBeLessThan(labelX);
    const [s2, l2] = await box('#wifi');
    expect(l2).toBeLessThan(s2);
  });

  test('a form reset restores it', async ({ page }) => {
    await page.getByRole('switch', { name: 'Wi-Fi' }).check();
    await page.evaluate(() => (document.getElementById('form') as HTMLFormElement).reset());
    await expect(page.getByRole('switch', { name: 'Wi-Fi' })).not.toBeChecked();
    await expect(page.getByRole('switch', { name: 'Dark mode' })).toBeChecked();
  });
});
