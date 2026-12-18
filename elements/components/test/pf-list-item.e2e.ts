import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-list-item', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-list-item'));

  test('rows are the items of a named list, the details on the left and the content on the right', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Device' });
    await expect(list.getByRole('listitem')).toHaveCount(2);
    const first = list.getByRole('listitem').first();
    const [title, content] = await first.evaluate((el) =>
      ['[part="title"]', '[data-name="content"]'].map((s) => el.shadowRoot!.querySelector(s)!.getBoundingClientRect().x));
    expect(content).toBeGreaterThan(title);
  });

  test('a cut title shows whole on hover', async ({ page }) => {
    const title = page.locator('#long [part="title"]');
    await title.hover();
    await expect(title).toHaveAttribute('title', /certainly be cut/);
  });

  test('a selectable row is a button the keyboard can press', async ({ page }) => {
    const action = page.getByRole('button', { name: 'Open the project' });
    await page.evaluate(() => document.getElementById('action')!.addEventListener('click', () => { document.body.dataset.clicked = 'yes'; }));
    await action.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('body')).toHaveAttribute('data-clicked', 'yes');
  });
});
