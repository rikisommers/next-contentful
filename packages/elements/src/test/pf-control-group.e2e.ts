import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

/** The four corner radii (px) of the surface that draws the control's border, in LTR: TL TR BR BL. */
const corners = (page: Page, selector: string, inner: string | null) =>
  page.locator(selector).evaluate((el, sel) => {
    const target = sel ? (el.shadowRoot!.querySelector(sel) as HTMLElement) : (el as HTMLElement);
    const cs = getComputedStyle(target);
    return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(parseFloat);
  }, inner);

test.describe('pf-control-group', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-control-group'));

  test('is a named group', async ({ page }) => {
    await expect(page.getByRole('group', { name: 'Actions' })).toBeVisible();
  });

  test('horizontal: only the outer corners stay round, and the borders overlap', async ({ page }) => {
    const [first, middle, last] = await Promise.all(['#b1', '#b2', '#b3'].map((id) => corners(page, id, '.control')));
    expect(first[0]).toBeGreaterThan(0); expect(first[3]).toBeGreaterThan(0);
    expect([first[1], first[2]]).toEqual([0, 0]);
    expect(middle).toEqual([0, 0, 0, 0]);
    expect([last[0], last[3]]).toEqual([0, 0]);
    expect(last[1]).toBeGreaterThan(0);
    const [a, b] = await Promise.all(['#b1', '#b2'].map((id) => page.locator(id).boundingBox()));
    expect(b!.x).toBeCloseTo(a!.x + a!.width - 1, 0);
  });

  test('vertical: the top child keeps its top corners, the bottom one its bottom corners', async ({ page }) => {
    const [up, down] = await Promise.all(['#v1', '#v2'].map((id) => corners(page, id, '.control')));
    expect(up[0]).toBeGreaterThan(0); expect(up[1]).toBeGreaterThan(0);
    expect([up[2], up[3]]).toEqual([0, 0]);
    expect([down[0], down[1]]).toEqual([0, 0]);
    expect(down[2]).toBeGreaterThan(0);
  });

  test('inputs, native buttons and menu triggers join too; slotted content keeps its own corners', async ({ page }) => {
    const input = await corners(page, '#in', '.field');
    expect([input[1], input[2]]).toEqual([0, 0]);
    expect(input[0]).toBeGreaterThan(0);
    expect(await corners(page, '#native', null)).toEqual([0, 0, 0, 0]);
    const menu = await corners(page, '#more-menu', '.trigger');
    expect([menu[0], menu[3]]).toEqual([0, 0]);
    expect(menu[1]).toBeGreaterThan(0);
    expect((await corners(page, '#inner', '.control')).every((r) => r > 0)).toBe(true);
  });

  test('re-lays out when children change, clearing what it set', async ({ page }) => {
    await page.locator('#b3').evaluate((el) => el.remove());
    const two = await corners(page, '#b2', '.control');
    expect(two[1]).toBeGreaterThan(0);
    await page.locator('#b2').evaluate((el) => { document.body.append(el); });
    expect((await corners(page, '#b2', '.control')).every((r) => r > 0)).toBe(true);
  });

  test('the focused child comes to the front', async ({ page }) => {
    await page.locator('#b2').focus();
    const z = await page.locator('#b2').evaluate((el) => getComputedStyle(el).zIndex);
    expect(z).toBe('2');
  });
});

test('a select and an input with hidden labels line up', async ({ page }) => {
  await open(page, 'pf-control-group');
  const field = (id: string) => page.locator(id).evaluate((el) => {
    const r = el.shadowRoot!.querySelector('.field')!.getBoundingClientRect();
    return [Math.round(r.top), Math.round(r.bottom)];
  });
  await expect.poll(() => field('#s')).toEqual(await field('#i'));
});
