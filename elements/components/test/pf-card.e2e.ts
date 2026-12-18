import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-card', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-card'));

  test('the title is a heading at its level, and its link covers the card', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 3, name: 'Design system' })).toBeVisible();
    const card = await page.locator('#linked').boundingBox();
    await page.mouse.click(card!.x + card!.width - 10, card!.y + 10); // on the media, far from the title
    await expect(page).toHaveURL(/#project$/);
  });

  test('the page’s own links in the card stay clickable', async ({ page }) => {
    await page.getByRole('link', { name: 'Another link' }).click();
    await expect(page).toHaveURL(/#other$/);
  });

  test('empty header, media and footer are not shown', async ({ page }) => {
    const shown = await page.locator('#bare').evaluate((el) =>
      ['.media', '.header', '.footer'].map((s) => (el.shadowRoot!.querySelector(s) as HTMLElement).offsetHeight > 0));
    expect(shown).toEqual([false, false, false]);
  });

  test('overflow-content scrolls the content between a pinned header and footer', async ({ page }) => {
    const box = await page.locator('#scroll').boundingBox();
    expect(box!.height).toBeLessThanOrEqual(201);
    const [scrolls, footerInside] = await page.locator('#scroll').evaluate((el) => {
      const content = el.shadowRoot!.querySelector('.content') as HTMLElement;
      const footer = el.shadowRoot!.querySelector('.footer')!.getBoundingClientRect();
      const host = el.getBoundingClientRect();
      return [content.scrollHeight > content.clientHeight, footer.bottom <= host.bottom + 1];
    });
    expect(scrolls).toBe(true);
    expect(footerInside).toBe(true);
  });
});

test('the card has one link for screen readers and Tab', async ({ page }) => {
  await open(page, 'pf-card');
  await expect(page.locator('#linked').getByRole('link')).toHaveCount(2); // the title, and the page's own link
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Design system' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Another link' })).toBeFocused();
});

test('selecting text in the card does not follow the link', async ({ page }) => {
  await open(page, 'pf-card');
  const text = page.getByText('Tokens and components.');
  const box = await text.boundingBox();
  await page.mouse.move(box!.x + 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + 60, box!.y + box!.height / 2);
  await page.mouse.up();
  await expect(page).not.toHaveURL(/#project$/);
});
