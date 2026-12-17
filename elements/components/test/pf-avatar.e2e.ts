import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-avatar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-avatar'));

  test('with alt it is one image named by it; without, it is decorative', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Ana Lima' })).toBeVisible();
    await expect(page.getByRole('img')).toHaveCount(1);
  });

  test('a picture that fails to load falls back to the initials', async ({ page }) => {
    await expect(page.locator('#broken')).toContainText('CJ');
  });

  test('sizes are 24, 32 and 40 px', async ({ page }) => {
    const size = (id: string) => page.locator(id).evaluate((el) => el.shadowRoot!.querySelector('.avatar')!.getBoundingClientRect().width);
    expect([await size('#sm'), await size('#plain'), await size('#lg')]).toEqual([24, 32, 40]);
  });
});
