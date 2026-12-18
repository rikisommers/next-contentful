import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-avatar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-avatar'));

  test('with alt it is one image named by it; without, it is decorative', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Ana Lima' })).toBeVisible();
    // Outside the group, only the named avatar is an image.
    await expect(page.locator('body > pf-avatar[role="img"]')).toHaveCount(1);
    await expect(page.locator('#plain')).not.toHaveAttribute('role');
  });

  test('a picture that fails to load falls back to the initials', async ({ page }) => {
    await expect(page.locator('#broken')).toContainText('CJ');
  });

  test('sizes are 24, 32 and 40 px', async ({ page }) => {
    const size = (id: string) => page.locator(id).evaluate((el) => el.shadowRoot!.querySelector('.avatar')!.getBoundingClientRect().width);
    expect([await size('#sm'), await size('#plain'), await size('#lg')]).toEqual([24, 32, 40]);
  });

  test('a group overlaps its avatars and counts the ones past max', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Team' });
    await expect(group.getByRole('img')).toHaveCount(3);
    await expect(group.getByRole('img', { name: 'Eve Moss' })).toBeVisible();
    await expect(group.getByRole('img', { name: 'Cai Jones' })).toBeHidden();
    await expect(group.getByRole('img', { name: '2 more' })).toBeVisible();
    const [a, b] = await group.locator('pf-avatar').evaluateAll((els) => els.slice(0, 2).map((el) => el.getBoundingClientRect()));
    expect(b.x).toBeLessThan(a.x + a.width);
    await group.evaluate((el) => el.setAttribute('max', '0'));
    await expect(group.getByRole('img')).toHaveCount(4);
  });
});
