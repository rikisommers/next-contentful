import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

const size = (page: Page, id: string, index = 0) =>
  page.locator(id).evaluate((el, i) => {
    const r = el.shadowRoot!.querySelectorAll('.bone')[i].getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  }, index);

test.describe('pf-skeleton', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-skeleton'));

  test('is hidden from screen readers', async ({ page }) => {
    await expect(page.locator('#text')).toHaveAttribute('aria-hidden', 'true');
  });

  test('shapes: lines with a shorter last, a 40px circle, a 16:9 block', async ({ page }) => {
    const [first, last] = [await size(page, '#text', 0), await size(page, '#text', 2)];
    expect(last.w).toBeLessThan(first.w);
    expect(await size(page, '#circle')).toEqual({ w: 40, h: 40 });
    const block = await size(page, '#block');
    expect(Math.abs(block.w / block.h - 16 / 9)).toBeLessThan(0.02);
  });
});
