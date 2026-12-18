import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-badge-count', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-badge-count'));

  test('a named group of counted badges, in order, zeros left out', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Devices by health' });
    await expect(group.getByRole('img')).toHaveCount(2);
    await expect(group.getByRole('img').nth(0)).toHaveAccessibleName('12 healthy');
    await expect(group.getByRole('img').nth(1)).toHaveAccessibleName('3 critical');
  });

  test('in table cells, beside a title and subtitle, sorted with the table', async ({ page }) => {
    const sites = page.locator('#sites');
    await expect(sites.getByRole('group', { name: 'North devices' }).getByRole('img')).toHaveCount(2);
    await expect(sites.locator('[data-pf-table-cell] pf-title-subtitle').first()).toContainText('North');
    await sites.getByRole('button', { name: 'Site' }).click();
    await sites.getByRole('button', { name: 'Site' }).click();
    const y = async (name: string) => (await sites.getByRole('group', { name }).boundingBox())!.y;
    expect(await y('South devices')).toBeLessThan(await y('North devices'));
  });
});
