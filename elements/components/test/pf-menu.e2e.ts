import { expect, test, type Page } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-menu', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-menu'));

  const trigger = (page: Page, id: string, name: string) => page.locator(`#${id}`).getByRole('button', { name });

  test('opens on its first item and moves with arrows, Home, End and typeahead, skipping disabled items', async ({ page }) => {
    await trigger(page, 'actions', 'Actions').click();
    const menu = page.locator('#actions').getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Download' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Download' })).toBeFocused();
    await page.keyboard.press('d');
    await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();
  });

  test('chooses an item with Enter, closes and returns focus to its trigger', async ({ page }) => {
    const button = trigger(page, 'actions', 'Actions');
    await button.click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect((await lastEvent(page, 'pf-select')).target).toBe('actions');
    await expect(page.locator('#actions').getByRole('menu')).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('a disabled item cannot be chosen', async ({ page }) => {
    await trigger(page, 'actions', 'Actions').click();
    await page.getByRole('menuitem', { name: 'Delete' }).click({ force: true });
    expect(await events(page, 'pf-select')).toHaveLength(0);
  });

  test('Esc and a click outside close it', async ({ page }) => {
    const button = trigger(page, 'actions', 'Actions');
    await button.click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#actions').getByRole('menu')).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#outside').click({ position: { x: 300, y: 10 } });
    await expect(page.locator('#actions').getByRole('menu')).toBeHidden();
  });

  test('persistent: keeps focus on its trigger, stays open after outside clicks and item clicks, closes on its trigger', async ({ page }) => {
    const button = trigger(page, 'columns', 'Columns');
    await button.click();
    const menu = page.locator('#columns').getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(button).toBeFocused();
    await page.getByRole('textbox', { name: 'Outside' }).click();
    await expect(menu).toBeVisible();
    await page.locator('#columns').getByRole('menuitem', { name: 'Area' }).click();
    await expect(menu).toBeVisible();
    await button.click();
    await expect(menu).toBeHidden();
  });

  test('hover: opens while the pointer rests on it and closes after it leaves', async ({ page }) => {
    await trigger(page, 'more', 'More').hover();
    const menu = page.locator('#more').getByRole('menu');
    await expect(menu).toBeVisible();
    await page.mouse.move(600, 600);
    await expect(menu).toBeHidden();
  });

  test('listbox: items are options and the active one is selected', async ({ page }) => {
    await trigger(page, 'sort', 'Sort by').click();
    await expect(page.locator('#sort').getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('option', { name: 'Name' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('option', { name: 'Date' })).toHaveAttribute('aria-selected', 'false');
  });

  test('a trigger elsewhere on the page opens it and reports its state', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Row actions' });
    await expect(button).toHaveAttribute('aria-haspopup', 'menu');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const menu = page.locator('#row').getByRole('menu');
    await expect(menu).toBeVisible();
    const [b, m] = await Promise.all([button.boundingBox(), menu.boundingBox()]);
    expect(m!.y).toBeGreaterThanOrEqual(b!.y + b!.height);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
