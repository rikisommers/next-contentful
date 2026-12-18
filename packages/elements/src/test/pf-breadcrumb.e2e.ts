import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-breadcrumb', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-breadcrumb'));

  test('a labelled navigation list, the current page last and not a link', async ({ page }) => {
    // The items are the host's light DOM, so check the tree as assistive tech reads it (flattened).
    await expect(page.locator('#links')).toMatchAriaSnapshot(`
      - navigation "Breadcrumb":
        - list:
          - listitem:
            - link "Home"
          - listitem:
            - link "Work"
          - listitem: This project
    `);
    await expect(page.locator('#links pf-breadcrumb-item[current] [aria-current="page"]')).toHaveCount(1);
  });

  test('following a link fires pf-select and goes there; a cancelled one stays', async ({ page }) => {
    await page.getByRole('link', { name: 'Home', exact: true }).click();
    expect((await lastEvent(page, 'pf-select')).detail).toEqual({ index: 0, label: 'Home', href: '#home' });
    await expect(page).toHaveURL(/#home$/);
    await page.getByRole('link', { name: 'Work', exact: true }).click();
    expect((await lastEvent(page, 'pf-select')).detail).toMatchObject({ index: 1 });
    await expect(page).toHaveURL(/#home$/);
  });

  test('items from values take prefixes, and Enter follows one without an href', async ({ page }) => {
    await expect(page.locator('#values')).toMatchAriaSnapshot(`
      - navigation "Device path":
        - list:
          - listitem:
            - link /L1. Network/
          - listitem:
            - link /L2. Site A/
          - listitem: /L3. Core switch/
    `);
    await expect(page.locator('#values pf-breadcrumb-item[current] [aria-current="page"]')).toHaveText('L3: Core switch');
    await page.getByRole('link', { name: 'L2: Site A' }).focus();
    await page.keyboard.press('Enter');
    expect((await lastEvent(page, 'pf-select')).detail).toEqual({ index: 1, label: 'L2: Site A', href: null });
  });
});

test('no separator before the first item, whether slotted or from values', async ({ page }) => {
  await open(page, 'pf-breadcrumb');
  const visible = (sel: string) => page.locator(sel).evaluateAll((items) =>
    items.map((item) => getComputedStyle(item.shadowRoot!.querySelector('.sep')!).display !== 'none'));
  expect(await visible('#links pf-breadcrumb-item')).toEqual([false, true, true]);
  expect(await page.locator('#values').evaluate((el) =>
    [...el.shadowRoot!.querySelectorAll('pf-breadcrumb-item')].map((item) => getComputedStyle(item.shadowRoot!.querySelector('.sep')!).display !== 'none'))).toEqual([false, true, true]);
});
