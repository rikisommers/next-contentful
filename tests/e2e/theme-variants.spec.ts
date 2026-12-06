import { test, expect } from '@playwright/test';

// Renders each card layout, nav style, cursor, page transition and footer style by
// overriding the theme in localStorage (as the theme editor does), and fails on page errors.
// Only the active theme is otherwise exercised, so this keeps the other variants honest.
interface Variant {
  path: string;
  data: Record<string, string>;
  navigate?: boolean;
}

const variants: Variant[] = [
  ...['colabs', 'formal', 'funky', 'reone', 'monks', 'img', 'formfun', 'mount', 'onto', 'onto2'].map((v) => ({ path: '/work', data: { cardLayout: v } })),
  ...['awwwards', 'awwwards2', 'awwwardsGlass', 'applause', 'applauseMain'].map((v) => ({ path: '/', data: { navTheme: v } })),
  ...['dot', 'gabriel', 'cta'].map((v) => ({ path: '/', data: { cursor: v } })),
  ...['tilt', 'tiltandwipe', 'wipe', 'fade', 'carousel', 'none'].map((v) => ({ path: '/', data: { pageTransition: v }, navigate: true })),
  // Text animations other than the default load on demand after hydration.
  ...['none', 'figma', 'linesup', 'lineposup', 'linefadeinup', 'charfade', 'charblur', 'charrandom', 'charcode', 'wordmask', 'navigators', 'wordsup'].map((v) => ({ path: '/', data: { textAnimation: v, textAnimationSec: v } })),
  // The CMS footer's own type wins over footerTheme when it has one.
  ...['textList', 'format', 'onto'].map((v) => ({ path: '/', data: { footerTheme: v } })),
];

test.describe('Theme variants', () => {
  for (const v of variants) {
    test(`${Object.entries(v.data)[0].join(' = ')} renders without errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript((data) => {
        window.localStorage.setItem('theme', JSON.stringify({ key: 'variant-test', data }));
        window.sessionStorage.setItem('visited', '1'); // skip the preloader
      }, v.data);

      await page.goto(v.path);
      await page.waitForLoadState('networkidle');
      await page.mouse.move(200, 200);
      await page.mouse.move(400, 300);
      await page.mouse.wheel(0, 2000);
      await page.waitForTimeout(300);

      if (v.navigate) {
        await page.locator('#navigation a[href="/work"]').first().click();
        await page.waitForURL('**/work');
        await expect(page.locator('main#main-content')).toHaveCount(1);
      }
      expect(errors).toEqual([]);
    });
  }
});
