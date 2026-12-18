import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-signal-strength', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-signal-strength'));

  test('bars by level in the level colour, the value and slotted text after them', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Signal strength: Good, -62 dBm' })).toBeVisible();
    await expect(page.locator('#good')).toContainText('-62 dBm');
    await expect(page.locator('#good')).toContainText('Office');
    const fills = await page.locator('#good rect').evaluateAll((rs) => rs.map((r) => getComputedStyle(r).fill));
    expect(fills.slice(0, 3)).toEqual(['rgb(22, 163, 74)', 'rgb(22, 163, 74)', 'rgb(22, 163, 74)']);
    expect(fills[3]).not.toBe('rgb(22, 163, 74)');
  });

  test('mono fills in the text colour; no value is no signal', async ({ page }) => {
    const fills = await page.locator('#mono rect').evaluateAll((rs) => rs.map((r) => getComputedStyle(r).fill));
    expect(fills[0]).toBe('rgb(0, 0, 255)');
    await expect(page.getByRole('img', { name: 'Signal strength: No signal' })).toBeVisible();
  });
});
