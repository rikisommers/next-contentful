import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

const layout = (page: Page) =>
  page.locator('#board').evaluate((el) => Object.fromEntries((el as unknown as { items: { id: string; x: number; y: number; w: number; h: number }[] }).items.map((i) => [i.id, [i.x, i.y, i.w, i.h]])));

const widget = (page: Page, name: string) => page.getByRole('group', { name });

test.describe('pf-dashboard', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-dashboard'));

  test('places widgets on 24 columns with 80px rows', async ({ page }) => {
    const traffic = (await widget(page, 'Traffic').boundingBox())!;
    const clients = (await widget(page, 'Clients').boundingBox())!;
    const alerts = (await widget(page, 'Alerts').boundingBox())!;
    expect(Math.round(traffic.height)).toBe(80 * 2 + 8);
    expect(Math.round(clients.x - (traffic.x + traffic.width))).toBe(8);
    expect(Math.round(alerts.y - (traffic.y + traffic.height))).toBe(8);
  });

  test('dragging a widget moves it, pushes the one in its way down and reports the layout', async ({ page }) => {
    await page.evaluate(() => {
      (window as unknown as { seen: unknown[] }).seen = [];
      document.querySelector('#board')!.addEventListener('pf-layout-change', (e) => (window as unknown as { seen: unknown[] }).seen.push((e as CustomEvent).detail.item.id));
    });
    const box = (await widget(page, 'Clients').boundingBox())!;
    const step = 80 + 8;
    await page.mouse.move(box.x + 40, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 60 + step / 2, { steps: 4 });
    await page.mouse.move(box.x + 40, box.y + 60 + step, { steps: 4 });
    await expect(page.locator('#board [part="placeholder"]')).toHaveCount(1);
    await page.mouse.up();
    await expect(page.locator('#board [part="placeholder"]')).toHaveCount(0);
    expect(await layout(page)).toEqual({ traffic: [0, 0, 12, 2], clients: [12, 1, 12, 2], alerts: [0, 3, 24, 2] });
    expect(await page.evaluate(() => (window as unknown as { seen: unknown[] }).seen)).toEqual(['clients']);
  });

  test('a press on a button in a widget doesn’t drag it', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Details' });
    const b = (await button.boundingBox())!;
    await page.mouse.move(b.x + 5, b.y + 5);
    await page.mouse.down();
    await page.mouse.move(b.x + 400, b.y + 200, { steps: 6 });
    await page.mouse.up();
    expect((await layout(page)).traffic).toEqual([0, 0, 12, 2]);
  });

  test('the corner handle resizes in whole cells', async ({ page }) => {
    const handle = widget(page, 'Traffic').locator('[part="resize-handle"]');
    const h = (await handle.boundingBox())!;
    const column = ((await widget(page, 'Traffic').boundingBox())!.width + 8) / 12;
    await page.mouse.move(h.x + 5, h.y + 5);
    await page.mouse.down();
    await page.mouse.move(h.x + 5 - column * 4, h.y + 5 + 88, { steps: 6 });
    await page.mouse.up();
    expect(await layout(page)).toMatchObject({ traffic: [0, 0, 8, 3], alerts: [0, 3, 24, 2] });
  });

  test('keyboard: arrows move, Shift and arrows resize, and the change is announced', async ({ page }) => {
    await widget(page, 'Clients').focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+ArrowDown');
    // Clients keeps its new place; Traffic, now in its way, moves down below it.
    expect(await layout(page)).toMatchObject({ clients: [11, 0, 12, 3], traffic: [0, 3, 12, 2] });
    await expect(page.locator('#board .sr')).toHaveText('Clients: 12 columns by 3 rows');
  });

  test('the menu reports Delete for its widget', async ({ page }) => {
    await page.evaluate(() => document.querySelector('#board')!.addEventListener('pf-remove', (e) => document.body.setAttribute('data-removed', (e as CustomEvent).detail.item.id)));
    await widget(page, 'Alerts').getByRole('button', { name: 'Widget actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-removed', 'alerts');
  });

  test('on a narrow screen the widgets flow onto 8 columns and can’t be changed', async ({ page }) => {
    await page.locator('#board').evaluate((el) => ((el as HTMLElement).style.width = '700px'));
    await expect(widget(page, 'Traffic')).not.toHaveAttribute('tabindex');
    const traffic = (await widget(page, 'Traffic').boundingBox())!;
    const clients = (await widget(page, 'Clients').boundingBox())!;
    expect(Math.abs(traffic.y - clients.y)).toBeLessThan(1);
    expect(Math.round(traffic.width)).toBe(Math.round((700 - 8 * 7) / 8 * 4 + 8 * 3));
  });
});
