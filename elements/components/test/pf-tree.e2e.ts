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

test.describe('pf-tree, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tree'));

  test('a node tooltip shows beside its row on hover and keyboard focus, and describes it', async ({ page }) => {
    const notes = page.getByRole('tree', { name: 'Notes' });
    const plan = notes.getByRole('treeitem', { name: 'Plan' });
    await expect(plan).toHaveAccessibleDescription('Due Friday');
    const tip = page.locator('#notes [part="tooltip"]');
    await plan.hover();
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText('Due Friday');
    const [r, t] = [(await plan.boundingBox())!, (await tip.boundingBox())!];
    expect(t.x).toBeGreaterThanOrEqual(r.x + r.width);
    await notes.getByRole('treeitem', { name: 'Ideas' }).hover();
    await expect(tip).toBeHidden();
    await page.mouse.move(600, 600);
    await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem').first().focus();
    await page.keyboard.press('Tab');
    await expect(plan).toBeFocused();
    await expect(tip).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(tip).toBeHidden();
  });

  test('size="lg" makes taller rows; the header sits above the tree', async ({ page }) => {
    const plan = page.getByRole('tree', { name: 'Notes' }).getByRole('treeitem', { name: 'Plan' });
    expect((await plan.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    const heading = (await page.getByRole('heading', { name: 'Notes' }).boundingBox())!;
    expect(heading.y + heading.height).toBeLessThanOrEqual((await plan.boundingBox())!.y);
  });
});

