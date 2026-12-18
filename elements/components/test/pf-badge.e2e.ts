import { expect, test } from '@playwright/test';
import { open } from './e2e';

const style = (el: Element, prop: string) => getComputedStyle(el.shadowRoot!.querySelector('.badge')!).getPropertyValue(prop);

test.describe('pf-badge', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-badge'));

  test('shows the label, then the slotted content', async ({ page }) => {
    await expect(page.locator('#icon')).toContainText('With icon');
    await expect(page.locator('#icon')).toContainText('and more');
  });

  test('high impact fills where low impact tints', async ({ page }) => {
    const [low, high] = await Promise.all(['#low', '#high'].map((id) => page.locator(id).evaluate(style, 'background-color')));
    expect(low).not.toBe(high);
    const border = await page.locator('#high').evaluate(style, 'border-top-color');
    expect(border).toBe('rgba(0, 0, 0, 0)');
  });

  test('lg is larger, rounded is a pill', async ({ page }) => {
    const [sm, lg] = await Promise.all(['#low', '#lg'].map((id) => page.locator(id).boundingBox()));
    expect(lg!.height).toBeGreaterThan(sm!.height);
    expect(parseFloat(await page.locator('#lg').evaluate(style, 'border-top-left-radius'))).toBeGreaterThan(100);
  });
});
