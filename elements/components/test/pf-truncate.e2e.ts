import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-truncate', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-truncate'));

  test('cuts long text to its box and shows it whole on hover; short text gets no tooltip', async ({ page }) => {
    const cut = page.locator('#cut');
    expect((await cut.boundingBox())!.width).toBeLessThanOrEqual(160);
    await expect(cut).toHaveText(/A long access point name on the third floor/);
    await cut.locator('[part="text"]').hover();
    await expect(cut).toHaveAttribute('title', /third floor/);
    const short = page.locator('#short');
    await short.locator('[part="text"]').hover();
    await expect(short).not.toHaveAttribute('title', /.+/);
  });
});
