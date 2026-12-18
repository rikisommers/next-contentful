import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-resizable', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-resizable'));

  const width = async (page: Page, id: string) => (await page.locator(`#${id}`).boundingBox())!.width;

  test('starts at its default sizes', async ({ page }) => {
    expect(Math.round(await width(page, 'files'))).toBeGreaterThanOrEqual(190);
    expect(Math.round(await width(page, 'files'))).toBeLessThanOrEqual(205);
  });

  test('arrow keys on the handle resize, within the limits', async ({ page }) => {
    const handle = page.getByRole('separator', { name: 'Resize files' });
    await handle.focus();
    const before = await width(page, 'files');
    await page.keyboard.press('ArrowRight');
    expect(await width(page, 'files')).toBeGreaterThan(before);
    expect((await lastEvent(page, 'pf-resize')).target).toMatch(/files|group/);
    for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
    expect(Math.round(await width(page, 'files'))).toBeLessThanOrEqual(Math.round(800 * 0.4) + 2);
  });

  test('dragging the handle resizes; near the minimum the collapsible panel snaps shut', async ({ page }) => {
    const handle = page.getByRole('separator', { name: 'Resize files' });
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(await width(page, 'files')).toBeGreaterThan(260);
    const now = (await handle.boundingBox())!;
    await page.mouse.move(now.x + now.width / 2, now.y + now.height / 2);
    await page.mouse.down();
    await page.mouse.move(now.x - 280, now.y + now.height / 2, { steps: 8 });
    await page.mouse.up();
    expect(await width(page, 'files')).toBeLessThan(5);
    expect((await lastEvent(page, 'pf-collapse')).detail).toMatchObject({ collapsed: true });
  });
});
