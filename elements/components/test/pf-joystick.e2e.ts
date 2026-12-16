import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-joystick', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-joystick'));

  test('arrow keys move the knob and it submits x,y', async ({ page }) => {
    await page.getByRole('slider', { name: 'Offset' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    const { x, y } = (await lastEvent(page, 'pf-change')).detail as { x: number; y: number };
    expect(x).toBeGreaterThan(50);
    expect(y).toBeLessThan(50);
    expect(await formEntries(page)).toEqual([`pad=${x},${y}`]);
  });

  test('dragging moves the knob to the pointer, kept inside the pad', async ({ page }) => {
    const pad = (await page.getByRole('slider', { name: 'Offset' }).boundingBox())!;
    await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2);
    await page.mouse.down();
    await page.mouse.move(pad.x + pad.width + 50, pad.y - 50, { steps: 5 });
    await page.mouse.up();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ x: 100, y: 0 });
  });
});
