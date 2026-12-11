import { test, expect, type Page } from '@playwright/test';

/** Click the first nav link to `href` and return ms until the new page's main is shown. */
async function navigate(page: Page, href: string): Promise<number> {
  const start = Date.now();
  await page.locator(`#navigation a[href="${href}"]`).first().click();
  await page.waitForURL(`**${href}`);
  await expect(page.locator('main#main-content')).toHaveCount(1);
  await expect(page.locator('main#main-content')).toBeVisible();
  return Date.now() - start;
}

test.describe('Page transitions', () => {
  test('navigating between pages leaves one page in the DOM', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await navigate(page, '/work');
    await expect(page.locator('main#main-content')).toHaveCount(1);
    await navigate(page, '/');
    await expect(page.locator('main#main-content')).toHaveCount(1);
  });

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('the page swaps without animating', async ({ page }) => {
      await page.addInitScript(() => {
        // A theme with a page transition (the CMS theme may have none).
        window.localStorage.setItem('theme', JSON.stringify({ key: 'reduced-motion-test', data: { pageTransition: 'fade' } }));
        window.sessionStorage.setItem('visited', '1');
        // Record the page transition animations each view transition runs.
        const w = window as unknown as { __vtAnims: string[] };
        w.__vtAnims = [];
        const orig = Document.prototype.startViewTransition;
        if (!orig) return;
        Document.prototype.startViewTransition = function (this: Document, arg?: Parameters<typeof orig>[0]) {
          const t = orig.call(this, arg);
          t.ready
            .then(() => {
              for (const a of document.getAnimations()) {
                const name = (a as CSSAnimation).animationName;
                if ((a.effect as KeyframeEffect | null)?.pseudoElement && name?.startsWith('page-')) w.__vtAnims.push(name);
              }
            })
            .catch(() => {});
          return t;
        } as typeof orig;
      });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await navigate(page, '/work');
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => (window as unknown as { __vtAnims: string[] }).__vtAnims)).toEqual([]);
    });
  });
});
