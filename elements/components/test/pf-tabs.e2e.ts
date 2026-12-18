import { expect, test } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

test.describe('pf-tabs', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tabs'));

  test('draws a tab per panel and shows the active panel', async ({ page }) => {
    await expect(page.getByRole('tablist', { name: 'Breakpoint' })).toBeVisible();
    await expect(page.locator('#tabs').getByRole('tab')).toHaveCount(4);
    await expect(page.getByRole('tab', { name: 'Small' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Small panel')).toBeVisible();
    await expect(page.getByText('Medium panel')).toBeHidden();
  });

  test('a click selects a tab and fires pf-change', async ({ page }) => {
    await page.getByRole('tab', { name: 'Medium' }).click();
    await expect(page.getByRole('tab', { name: 'Medium' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Medium panel')).toBeVisible();
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ value: 'md' });
  });

  test('arrows, Home and End move between tabs, skipping disabled ones', async ({ page }) => {
    await page.getByRole('tab', { name: 'Small' }).click();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Medium' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Large', exact: true })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'Small' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Large', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Large panel')).toBeVisible();
  });

  test('a disabled tab cannot be selected', async ({ page }) => {
    await page.getByRole('tab', { name: 'Extra large' }).click({ force: true });
    await expect(page.getByRole('tab', { name: 'Small' })).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('pf-tabs, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-tabs'));

  test('line: the indicator sits under the selected tab and slides to a new one', async ({ page }) => {
    const indicator = page.locator('#line [part="indicator"]');
    const list = page.getByRole('tab', { name: 'List', exact: true });
    const board = page.getByRole('tab', { name: /^Board with a long name/ });
    const under = async (tab: typeof list) => {
      const [t, i] = await Promise.all([tab.boundingBox(), indicator.boundingBox()]);
      return Math.abs(t!.x - i!.x) < 2 && Math.abs(t!.width - i!.width) < 2 && i!.y >= t!.y + t!.height - 2;
    };
    await expect.poll(() => under(list)).toBe(true);
    await board.click();
    await expect.poll(() => under(board)).toBe(true);
  });

  test('a tab shows content slotted for it after its label', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Board with a long name 12' })).toBeVisible();
  });

  test('nested tabsets: an inner tab changes only the inner panel', async ({ page }) => {
    await page.getByRole('tab', { name: 'Inner y' }).click();
    await expect(page.getByText('Inner y panel')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Outer one' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Outer two' }).click();
    await expect(page.getByText('Outer two panel')).toBeVisible();
    await page.getByRole('tab', { name: 'Outer one' }).click();
    await expect(page.getByRole('tab', { name: 'Inner y' })).toHaveAttribute('aria-selected', 'true');
  });

  test('pf-activate fires once per panel, before pf-change', async ({ page }) => {
    await page.getByRole('tab', { name: 'Medium' }).click();
    await page.getByRole('tab', { name: 'Small' }).click();
    await page.getByRole('tab', { name: 'Medium' }).click();
    const log = (await events(page)).filter((e) => e.target === 'tabs' || e.type === 'pf-activate').map((e) => `${e.type}:${(e.detail as { value: string }).value}`);
    expect(log.slice(0, 2)).toEqual(['pf-activate:md', 'pf-change:md']);
    expect(log.filter((l) => l.startsWith('pf-activate'))).toEqual(['pf-activate:md']);
    await expect(page.locator('pf-tab-panel[value="md"]')).toHaveAttribute('activated', '');
  });

  test('tabs as data: a tab without a panel shows none, one with a panel shows it', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'All', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Open items')).toBeHidden();
    await page.getByRole('tab', { name: 'Open', exact: true }).click();
    await expect(page.getByText('Open items')).toBeVisible();
  });

  test('Space selects a tab without scrolling the page', async ({ page }) => {
    await page.getByRole('tab', { name: 'Outer two' }).focus();
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press('Space');
    await expect(page.getByRole('tab', { name: 'Outer two' })).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => scrollY)).toBe(y);
  });
});
