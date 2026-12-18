import { expect, test, type Locator } from '@playwright/test';
import { open } from './e2e';

/** The term's and details' left edges and tops. */
const boxes = (item: Locator) =>
  item.evaluate((el) => ['.term', '.details'].map((s) => {
    const r = el.shadowRoot!.querySelector(s)!.getBoundingClientRect();
    return { x: r.x, y: r.y };
  }));

test.describe('pf-description-list', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-description-list'));

  test('a named list of terms and their details', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Project' });
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(list.getByRole('term').first()).toHaveText('Client', { useInnerText: true });
    expect(await list.getByRole('definition').first().ariaSnapshot()).toContain('A studio');
  });

  test('rows put the details beside the term; stacked puts them under it', async ({ page }) => {
    const [term, details] = await boxes(page.locator('#rows pf-description-item').first());
    expect(details.x).toBeGreaterThan(term.x);
    expect(details.y).toBe(term.y);
    const [sTerm, sDetails] = await boxes(page.locator('#stacked pf-description-item'));
    expect(sDetails.x).toBe(sTerm.x);
    expect(sDetails.y).toBeGreaterThan(sTerm.y);
  });
});
