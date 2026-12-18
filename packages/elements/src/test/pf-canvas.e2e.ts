import { expect, test, type Page } from '@playwright/test';
import { open } from './e2e';

const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

test.describe('pf-canvas', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-canvas'));

  test('is a region named by its heading, with tiles named by theirs', async ({ page }) => {
    await expect(page.getByRole('region', { name: 'Design systems work' })).toBeVisible();
    // The tiles are the page's own children of the canvas (slotted), so they're found from the host.
    const grid = page.locator('#grid');
    await expect(grid.getByRole('article', { name: 'Component library' })).toBeVisible();
    await expect(grid.getByRole('article', { name: 'In common' })).toBeVisible();
    await expect(page.locator('#full').getByRole('button', { name: 'Open' })).toBeVisible();
  });

  test('the grid follows its container: spans where two columns fit, one column where they do not', async ({ page }) => {
    // 900px holds three 16rem columns: the wide tile spans two, the full one the row.
    const wide = await box(page, '#wide');
    const one = await box(page, '#one');
    const full = await box(page, '#full');
    expect(wide.width).toBeGreaterThan(one.width * 1.8);
    expect(Math.round(full.width)).toBe(900);

    // A narrow container (not the screen): every tile takes the one column.
    await page.locator('#frame').evaluate((el) => ((el as HTMLElement).style.width = '360px'));
    await expect.poll(async () => Math.round((await box(page, '#wide')).width)).toBe(360);
    expect(Math.round((await box(page, '#one')).width)).toBe(360);
  });

  test('while loading: busy, placeholders, a status; tiles join as they arrive; the empty slot only when there are none', async ({ page }) => {
    const canvas = page.getByRole('region', { name: 'Streaming answer' });
    const host = page.locator('#streaming');
    await expect(host.getByText('Answers show here.')).toBeVisible();
    await page.locator('#streaming').evaluate((el) => ((el as unknown as { loading: boolean }).loading = true));
    await expect(canvas).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('status')).toHaveText('Loading the answer');
    await expect(host.getByText('Answers show here.')).toBeHidden();
    await expect(page.locator('#streaming').locator('[part="placeholder"]')).toHaveCount(2);

    await page.locator('#streaming').evaluate((el) => {
      const tile = document.createElement('pf-canvas-tile');
      tile.setAttribute('heading', 'First tile');
      el.append(tile);
    });
    await expect(host.getByRole('article', { name: 'First tile' })).toBeVisible();

    await page.locator('#streaming').evaluate((el) => ((el as unknown as { loading: boolean }).loading = false));
    await expect(canvas).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('#streaming').locator('[part="placeholder"]')).toHaveCount(0);
    await expect(canvas.getByRole('status')).toHaveCount(0);
    await expect(host.getByText('Answers show here.')).toBeHidden();
  });
});
