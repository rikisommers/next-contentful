import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-chip-list', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-chip-list'));

  test('removes a chip by keyboard; focus moves to the next', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Filters' });
    await expect(list.getByRole('listitem')).toHaveCount(3);
    await page.getByRole('button', { name: 'Remove Status: Online' }).focus();
    await page.keyboard.press('Enter');
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Remove Floor 2' })).toBeFocused();
    expect((await lastEvent(page, 'pf-remove')).detail).toEqual({ values: ['Status: Online'] });
  });

  test('Clear all removes every chip', async ({ page }) => {
    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(page.getByRole('list', { name: 'Filters' }).getByRole('listitem')).toHaveCount(0);
    expect(((await lastEvent(page, 'pf-remove')).detail as { values: string[] }).values).toHaveLength(3);
  });

  test('overflow: one line, a +N counter that names and lists the rest; it follows the width', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Tags' });
    const counter = list.getByRole('button', { name: /more:/ });
    await expect(counter).toBeVisible();
    const hidden = Number((await counter.textContent())!.replace('+', ''));
    expect(hidden).toBeGreaterThan(0);
    await expect(list.locator(':scope > li.item')).toHaveCount(6 - hidden);
    const box = (await page.locator('#tags').boundingBox())!;
    expect(box.height).toBeLessThan(40);
    await counter.hover();
    await expect(page.locator('#tags pf-tooltip .tip li')).toHaveCount(hidden);
    await page.locator('#cell').evaluate((el) => ((el as HTMLElement).style.width = '900px'));
    await expect(counter).toHaveCount(0);
    await expect(list.locator(':scope > li.item')).toHaveCount(6);
  });
});
