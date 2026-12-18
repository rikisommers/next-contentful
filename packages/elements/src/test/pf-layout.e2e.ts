import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

const boxes = (page: Page, id: string) =>
  page.locator(id).evaluate((el) => ['[part="master"]', '[part="detail"]'].map((s) => {
    const r = el.shadowRoot!.querySelector(s)!.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width };
  }));

test.describe('pf-layout', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-layout'));

  test('master beside the detail, 16rem wide, the detail scrolling on its own', async ({ page }) => {
    const [master, detail] = await boxes(page, '#wide');
    expect(Math.round(master.w)).toBe(256);
    expect(detail.x).toBeGreaterThan(master.x);
    expect(await page.locator('#wide').evaluate((el) => {
      const d = el.shadowRoot!.querySelector('[part="detail"]')!;
      return d.scrollHeight > d.clientHeight;
    })).toBe(true);
  });

  test('in a narrow container the master stacks over the detail', async ({ page }) => {
    const [master, detail] = await boxes(page, '#narrow');
    expect(detail.y).toBeGreaterThan(master.y);
    expect(Math.round(detail.x)).toBe(Math.round(master.x));
  });
});
