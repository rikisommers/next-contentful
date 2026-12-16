import { test, expect } from '@playwright/test';

// The theme editor only exists in development.
test('theme editor opens and renders its sections without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const trigger = page.locator('pf-sidebar-trigger[target="theme-editor"]');
  test.skip((await trigger.count()) === 0, 'Theme editor is development only');
  const open = trigger.getByRole('button');
  await expect(open).toHaveAccessibleName('Theme editor');
  await open.click();
  await expect(open).toHaveAttribute('aria-expanded', 'true');

  // A sidebar on the right that pushes the page and the fixed navigation aside.
  const panel = page.getByRole('navigation', { name: 'Theme editor' });
  await expect(panel).toBeVisible();
  // The editor is the sidebar's slotted content.
  const fields = page.locator('pf-sidebar#theme-editor > [slot="sidebar-content"] fieldset');
  await expect(fields.first()).toBeVisible();
  expect(await fields.count()).toBeGreaterThan(10);
  const navigation = page.locator('#navigation');
  await expect
    .poll(async () => Math.round((await navigation.boundingBox())!.width + (await panel.boundingBox())!.width))
    .toBe(page.viewportSize()!.width);

  await panel.getByRole('button', { name: 'Theme editor' }).click();
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  expect(errors).toEqual([]);
});
