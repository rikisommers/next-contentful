import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-loading', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-loading'));

  test('each is a named status', async ({ page }) => {
    await expect(page.getByRole('status', { name: 'Loading', exact: true })).toHaveText('Loading results');
    await expect(page.getByRole('status', { name: 'Typing' })).toBeVisible();
    await expect(page.getByRole('status', { name: 'Retrying' })).toBeVisible();
  });

  test('draws its variant, sized', async ({ page }) => {
    const shapes = (id: string) => page.locator(`#${id}`).evaluate((el) => el.shadowRoot!.querySelectorAll('.shape').length);
    expect(await shapes('typing')).toBe(3);
    expect(await shapes('wave')).toBe(5);
    const [size, rem] = await page.locator('#spin').evaluate((el) => [
      (el.shadowRoot!.querySelector('.spinner') as HTMLElement).offsetWidth, // not the rect: it's rotating
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    ]);
    expect(size).toBeCloseTo(1.5 * rem, 0);
  });
});
