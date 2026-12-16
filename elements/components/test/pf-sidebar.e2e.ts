import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-sidebar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-sidebar'));

  const nav = (page: Page) => page.getByRole('navigation', { name: 'Docs' });
  const pageTrigger = (page: Page) => page.locator('pf-sidebar-trigger').getByRole('button', { name: 'Docs' });

  test('a trigger in the page collapses it to an icon rail and opens it again', async ({ page }) => {
    const open = (await nav(page).boundingBox())!.width;
    await pageTrigger(page).click();
    await expect(pageTrigger(page)).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(async () => (await nav(page).boundingBox())!.width).toBeLessThan(open / 2);
    expect((await lastEvent(page, 'pf-toggle')).detail).toMatchObject({ open: false });
    await pageTrigger(page).click();
    await expect(pageTrigger(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('its links are reachable by keyboard and the active one is current', async ({ page }) => {
    // The items are slotted into the sidebar's navigation, so they are found from the page.
    await expect(page.getByRole('link', { name: 'Start' })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: 'Start' }).focus();
    // Then the submenu's summary, then its first link.
    await page.keyboard.press('Tab');
    await expect(page.locator('#nav pf-sidebar-submenu summary')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Colour' })).toBeFocused();
  });

  test('the resize handle changes its width by keys', async ({ page }) => {
    const handle = page.getByRole('separator', { name: 'Resize Docs' });
    const before = (await nav(page).boundingBox())!.width;
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await nav(page).boundingBox())!.width).toBeGreaterThan(before);
    expect(((await lastEvent(page, 'pf-resize')).detail as { width: number }).width).toBeGreaterThan(before);
  });
});

test.describe('pf-sidebar, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-sidebar'));

  test('an item keeps its actions beside the link, not in it', async ({ page }) => {
    const action = page.getByRole('button', { name: 'Colour options' });
    await expect(action).toBeVisible();
    const link = page.locator('pf-sidebar-item[label="Colour"]').locator('a');
    expect(await link.evaluate((a) => a.querySelector('button'))).toBeNull();
    const [l, b] = [(await link.boundingBox())!, (await action.boundingBox())!];
    expect(b.x).toBeGreaterThanOrEqual(l.x + l.width - 1);
  });

  test('on the icon rail a submenu flies out on hover and closes when the mouse leaves', async ({ page }) => {
    const reports = page.locator('#outer pf-sidebar-submenu');
    await reports.scrollIntoViewIfNeeded();
    await reports.locator('summary').hover();
    await expect(reports).toHaveAttribute('open', '');
    const daily = page.locator('#outer pf-sidebar-item[label="Daily"] a');
    await expect(daily).toBeVisible();
    await page.locator('#outer pf-sidebar-submenu summary').click();
    await expect(reports).toHaveAttribute('open', '');
    await daily.hover();
    await expect(reports).toHaveAttribute('open', '');
    await page.mouse.move(700, 5);
    await expect(reports).not.toHaveAttribute('open');
  });

  test('a sidebar in another one\'s page content: opened modally, the outer panel goes inert too', async ({ page }) => {
    const open = page.getByRole('button', { name: 'Open details' });
    await open.scrollIntoViewIfNeeded();
    await open.click();
    await expect(page.locator('#details')).toHaveAttribute('open', '');
    const outerPanel = page.getByRole('navigation', { name: 'Main' });
    await expect(outerPanel).toHaveAttribute('inert', '');
    await page.keyboard.press('Escape');
    await expect(page.locator('#details')).not.toHaveAttribute('open');
    await expect(outerPanel).not.toHaveAttribute('inert');
  });

  test('size auto fits its content', async ({ page }) => {
    const panel = page.locator('#auto').locator('[part="panel"]');
    const text = page.locator('#auto p');
    const [p, t] = [(await panel.boundingBox())!, (await text.boundingBox())!];
    expect(p.width).toBeGreaterThanOrEqual(t.width);
    expect(p.width).toBeLessThan(t.width + 80);
  });
});
