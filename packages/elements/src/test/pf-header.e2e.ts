import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-header', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-header'));

  test('renders the title at its size’s level, or at `level`', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Case studies' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Related' })).toBeVisible();
    const [big, small] = await Promise.all(['#page', '#section'].map((id) =>
      page.locator(id).evaluate((el) => parseFloat(getComputedStyle(el.shadowRoot!.querySelector('.title')!).fontSize))));
    expect(big).toBeGreaterThan(small);
  });

  test('shows the eyebrow and subtitle, and the actions on the title row', async ({ page }) => {
    await expect(page.getByText('Work', { exact: true })).toBeVisible();
    await expect(page.getByText('Newest first')).toBeVisible();
    const [title, action] = await Promise.all([
      page.getByRole('heading', { name: 'Case studies' }).boundingBox(),
      page.getByRole('button', { name: 'New' }).boundingBox(),
    ]);
    expect(action!.x).toBeGreaterThan(title!.x + title!.width);
  });
});
