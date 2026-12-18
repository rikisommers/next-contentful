import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-src-dest', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-src-dest'));

  test('reads from source to destination, the arrows named', async ({ page }) => {
    const route = page.locator('#route');
    await expect(route.getByRole('img', { name: 'to and from' })).toBeVisible();
    const xs = await route.evaluate((el) =>
      ['[part="src-title"]', '[part="src"]', '[part="arrows"]', '[part="dest"]', '[part="dest-title"]'].map((s) => el.shadowRoot!.querySelector(s)!.getBoundingClientRect().x));
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    await route.evaluate((el) => el.setAttribute('one-way', ''));
    await expect(route.getByRole('img', { name: 'to', exact: true })).toBeVisible();
  });
});
