import { expect, test, type Page } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

/** Whether the item's native details is open (its slotted text sits in the host, which always has a box). */
const isOpen = (page: Page, host: string, id: string) =>
  page.locator(`${host} pf-accordion-item[item-id="${id}"] details`).evaluate((d) => (d as HTMLDetailsElement).open);

test.describe('pf-accordion', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-accordion'));

  test('Enter and clicks toggle an item, firing pf-toggle', async ({ page }) => {
    expect(await isOpen(page, '#acc', 'what')).toBe(true);
    expect(await isOpen(page, '#acc', 'ship')).toBe(false);
    await page.getByText('Shipping').click();
    expect(await isOpen(page, '#acc', 'ship')).toBe(true);
    expect((await lastEvent(page, 'pf-toggle')).detail).toEqual({ open: true });
    await page.locator('#acc pf-accordion-item[item-id="ship"] summary').focus();
    await page.keyboard.press('Enter');
    expect(await isOpen(page, '#acc', 'ship')).toBe(false);
    expect((await lastEvent(page, 'pf-toggle')).detail).toEqual({ open: false });
    await expect(page.locator('#acc pf-accordion-item[item-id="ship"] details')).toHaveAttribute('data-state', 'collapsed');
  });

  test('a disabled item does not open', async ({ page }) => {
    await page.getByText('Legacy').click();
    expect(await isOpen(page, '#acc', 'old')).toBe(false);
    expect(await events(page, 'pf-toggle')).toHaveLength(0);
  });

  test('openAll, closeAll and toggleById skip disabled items', async ({ page }) => {
    await page.evaluate(() => (document.getElementById('acc') as HTMLElement & { openAll(): void }).openAll());
    expect([await isOpen(page, '#acc', 'ship'), await isOpen(page, '#acc', 'old')]).toEqual([true, false]);
    await page.evaluate(() => (document.getElementById('acc') as HTMLElement & { closeAll(): void }).closeAll());
    expect(await isOpen(page, '#acc', 'what')).toBe(false);
    await page.evaluate(() => (document.getElementById('acc') as HTMLElement & { toggleById(id: string): void }).toggleById('ship'));
    expect(await isOpen(page, '#acc', 'ship')).toBe(true);
  });

  test('when the browser opens it (find-in-page), the item follows and fires pf-toggle', async ({ page }) => {
    await page.locator('#acc pf-accordion-item[item-id="ship"] details').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    await expect(page.locator('#acc pf-accordion-item[item-id="ship"]')).toHaveAttribute('open', '');
    expect((await lastEvent(page, 'pf-toggle')).detail).toEqual({ open: true });
  });

  test('closed content takes no space once collapsed', async ({ page }) => {
    const height = () => page.locator('#acc pf-accordion-item[item-id="what"]').evaluate((el) => el.getBoundingClientRect().height);
    const opened = await height();
    await page.getByText('What is this?').click();
    await expect.poll(height).toBeLessThan(opened - 10);
  });

  test('exclusive: opening one closes the other', async ({ page }) => {
    expect(await isOpen(page, '#one', 'a')).toBe(true);
    await page.getByText('Beta').click();
    expect(await isOpen(page, '#one', 'b')).toBe(true);
    expect(await isOpen(page, '#one', 'a')).toBe(false);
  });
});
