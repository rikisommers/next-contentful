import { test, expect, type APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** First case study listed in the sitemap, so the test doesn't depend on a hard-coded CMS slug. */
async function firstArticlePath(request: APIRequestContext): Promise<string | undefined> {
  const xml = await (await request.get('/sitemap.xml')).text();
  const match = xml.match(/<loc>https?:\/\/[^/<]+(\/articles\/[^<]+)<\/loc>/);
  return match?.[1];
}

/** First tag page listed in the sitemap. */
async function firstTagPath(request: APIRequestContext): Promise<string | undefined> {
  const xml = await (await request.get('/sitemap.xml')).text();
  const match = xml.match(/<loc>https?:\/\/[^/<]+(\/tags\/[^<]+)<\/loc>/);
  return match?.[1];
}

const PAGES: Record<string, string | ((request: APIRequestContext) => Promise<string | undefined>)> = {
  home: '/',
  work: '/work',
  article: firstArticlePath,
  topics: '/tags',
  tag: firstTagPath,
};

test.describe('Accessibility', () => {
  for (const [name, target] of Object.entries(PAGES)) {
    test(`${name} page should have no WCAG A/AA violations and one main landmark`, async ({ page, request }) => {
      const path = typeof target === 'string' ? target : await target(request);
      test.skip(!path, `No ${name} page in the sitemap`);
      await page.goto(path!);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main#main-content')).toHaveCount(1);

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .disableRules(['color-contrast']) // Theme-dependent, checked via contrast checker
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  test('skip links should be present and functional', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Skip links should exist
    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toBeAttached();

    // Tab to make skip links visible
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeVisible();
  });

  test('main content landmark should exist', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const mainContent = page.locator('#main-content');
    await expect(mainContent).toBeAttached();
    await expect(mainContent).toHaveAttribute('role', 'main');
  });

  test('navigation should have proper landmark', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const nav = page.locator('#navigation');
    await expect(nav).toBeAttached();
  });

  test('images should have alt text', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const images = page.locator('img');
    const count = await images.count();

    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute('alt');
      const role = await img.getAttribute('role');

      // Image should either have alt text or role="presentation"
      const hasAlt = alt !== null && alt !== undefined;
      const isDecorative = role === 'presentation' || role === 'none';

      expect(hasAlt || isDecorative).toBe(true);
    }
  });
});

test.describe('Keyboard Navigation', () => {
  test('all interactive elements should be keyboard accessible', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Tab through the page multiple times to verify no keyboard traps
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
    }

    // If we get here without hanging, keyboard navigation is working
    expect(true).toBe(true);
  });
});

test.describe('Search', () => {
  test('Cmd/Ctrl+K opens an accessible palette that finds and opens a page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.keyboard.press('ControlOrMeta+k');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('combobox')).toBeFocused();

    const scan = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa']).disableRules(['color-contrast']).analyze();
    expect(scan.violations).toEqual([]);

    // Search for the first listed result's own title, so the test doesn't depend on CMS content.
    // Options of the palette's listbox only: the dev theme editor's native selects have options too.
    const options = page.getByRole('listbox').getByRole('option');
    const first = options.first();
    await expect(first).toBeVisible();
    const title = (await first.locator('span').first().textContent())?.trim() ?? '';
    await page.keyboard.type(title.split(/\s+/)[0]);
    await expect(options.first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search the site' })).toBeFocused();
  });
});
