import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-inline-edit', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-inline-edit'));

  test('edits with the keyboard: Enter saves, Esc cancels', async ({ page }) => {
    const edit = page.getByRole('button', { name: 'Edit Project name' });
    await edit.focus();
    await page.keyboard.press('Enter');
    const field = page.getByRole('textbox', { name: 'Project name' });
    await expect(field).toBeFocused();
    await page.keyboard.type('Orbit');
    await page.keyboard.press('Escape');
    await expect(edit).toBeFocused();
    await expect(page.locator('#name')).toContainText('Atlas');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Orbit');
    await page.keyboard.press('Enter');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'Orbit', previous: 'Atlas' });
    await expect(page.getByRole('button', { name: 'Edit Project name' })).toBeFocused();
    await expect(page.locator('#name')).toContainText('Orbit');
  });

  test('refuses an empty required value, and leaving the field keeps focus where it went', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Project name' }).click();
    const field = page.getByRole('textbox', { name: 'Project name' });
    await field.fill('');
    await page.keyboard.press('Enter');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('Enter a value');
    await field.fill('Nova');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await expect(page.locator('#name')).toContainText('Nova');
  });

  test('edits a cell in a table, which reads the page cell again', async ({ page }) => {
    // The cells' content is slotted from the element's light DOM, so look in the element, not the shadow table.
    const host = page.locator('#projects');
    const table = page.getByRole('table', { name: 'Projects' });
    await host.getByRole('button', { name: 'Edit Name for Beacon' }).click();
    await host.getByRole('textbox', { name: 'Name for Beacon' }).fill('Aardvark');
    await page.keyboard.press('Enter');
    await expect(table.getByRole('cell', { name: /^Aardvark/ })).toBeVisible();
    // The source cell was updated, so sorting by name puts the renamed row first.
    await table.getByRole('button', { name: 'Name' }).click();
    await expect.poll(() => table.locator('tbody tr').evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.id))).toEqual(['b', 'a']);
  });
});
