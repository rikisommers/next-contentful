import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-tree', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tree'));

  const item = (page: Page, tree: string, name: string) => page.getByRole('tree', { name: tree }).getByRole('treeitem', { name, exact: true });

  test('arrows expand, move into and choose an item', async ({ page }) => {
    await item(page, 'Files', 'Docs').focus();
    await page.keyboard.press('ArrowRight');
    await expect(item(page, 'Files', 'Docs')).toHaveAttribute('aria-expanded', 'true');
    expect((await lastEvent(page, 'pf-expand')).detail).toMatchObject({ value: 'docs', expanded: true });
    await page.keyboard.press('ArrowDown');
    await expect(item(page, 'Files', 'Intro')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(item(page, 'Files', 'Intro')).toHaveAttribute('aria-selected', 'true');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: 'intro' });
    await page.keyboard.press('ArrowLeft');
    await expect(item(page, 'Files', 'Docs')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(item(page, 'Files', 'Docs')).toHaveAttribute('aria-expanded', 'false');
  });

  test('typeahead moves to the next item starting with the letter', async ({ page }) => {
    await item(page, 'Files', 'Docs').focus();
    await page.keyboard.press('s');
    await expect(item(page, 'Files', 'Source')).toBeFocused();
  });

  test('a disabled item cannot be chosen', async ({ page }) => {
    await item(page, 'Files', 'Readme').click({ force: true });
    await expect(item(page, 'Files', 'Readme')).not.toHaveAttribute('aria-selected', 'true');
  });

  test('checks cascade down and report mixed up', async ({ page }) => {
    await item(page, 'Permissions', 'Content').locator('[part="checkbox"]').first().click();
    await expect(item(page, 'Permissions', 'Read')).toHaveAttribute('aria-checked', 'true');
    await expect(item(page, 'Permissions', 'Write')).toHaveAttribute('aria-checked', 'true');
    await item(page, 'Permissions', 'Read').locator('[part="checkbox"]').first().click();
    await expect(item(page, 'Permissions', 'Content')).toHaveAttribute('aria-checked', 'mixed');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ values: ['write'] });
  });
});
