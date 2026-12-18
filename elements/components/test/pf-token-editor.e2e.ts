import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-token-editor', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-token-editor'));

  const color = (page: import('@playwright/test').Page, selector: string) =>
    page.locator(selector).evaluate((el) => getComputedStyle(el).color);

  test('changes a token live, for every element reading it', async ({ page }) => {
    expect(await color(page, '#sample')).toBe('rgb(15, 23, 42)');
    const value = page.getByRole('combobox', { name: '--token-text-foreground value' });
    await value.fill('#c62828');
    await value.press('Enter');
    await expect.poll(() => color(page, '#sample')).toBe('rgb(198, 40, 40)');
    expect((await lastEvent(page, 'pf-change')).detail).toMatchObject({ overrides: { light: { '--token-text-foreground': '#c62828' } } });
    // A reference to another token works too.
    await value.fill('var(--token-color-base-blue-800)');
    await value.press('Enter');
    await expect.poll(() => color(page, '#sample')).toBe('rgb(21, 101, 192)');
    await page.getByRole('button', { name: 'Reset --token-text-foreground' }).click();
    await expect.poll(() => color(page, '#sample')).toBe('rgb(15, 23, 42)');
  });

  test('picks a colour with the picker', async ({ page }) => {
    await page.getByLabel('--token-text-foreground colour').fill('#00897b');
    await expect.poll(() => color(page, '#sample')).toBe('rgb(0, 137, 123)');
    await expect(page.getByRole('combobox', { name: '--token-text-foreground value' })).toHaveValue('#00897b');
  });

  test('switches to dark and edits dark values on their own', async ({ page }) => {
    await page.getByRole('group', { name: 'Scheme' }).getByRole('button', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => color(page, '#sample')).toBe('rgb(255, 255, 255)');
    const value = page.getByRole('combobox', { name: '--token-text-foreground value' });
    await expect(value).toHaveValue('var(--token-color-base-white)');
    await value.fill('#e0e0e0');
    await value.press('Enter');
    await expect.poll(() => color(page, '#sample')).toBe('rgb(224, 224, 224)');
    await page.getByRole('group', { name: 'Scheme' }).getByRole('button', { name: 'Light' }).click();
    await expect.poll(() => color(page, '#sample')).toBe('rgb(15, 23, 42)');
  });

  test('measures contrast and flags pairs below AA', async ({ page }) => {
    await page.locator('pf-token-editor').locator('summary', { hasText: 'Contrast' }).click();
    const text = page.locator('pf-token-editor').locator('.pair').filter({ has: page.getByText('Text on the background', { exact: true }) });
    await expect(text.locator('.ratio')).toHaveText(/^1[5-9]\.\d\d:1$/);
    const value = page.getByRole('combobox', { name: '--token-text-foreground value' });
    await value.fill('#dddddd');
    await value.press('Enter');
    await expect(text).toHaveAttribute('data-fail', '');
    await expect(page.locator('pf-token-editor').locator('summary', { hasText: 'Contrast' })).toContainText('below AA');
  });

  test('downloads the changes as DTCG JSON', async ({ page }) => {
    const value = page.getByRole('combobox', { name: '--token-surface-background value' });
    await value.fill('#fffdf5');
    await value.press('Enter');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download JSON' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('tokens.tokens.json');
    const text = await new Promise<string>((resolve, reject) => {
      file.createReadStream().then((stream) => {
        let body = '';
        stream.on('data', (chunk) => (body += chunk));
        stream.on('end', () => resolve(body));
        stream.on('error', reject);
      }, reject);
    });
    expect(JSON.parse(text)).toEqual({ light: { 'token-surface-background': { $value: '#fffdf5', $type: 'color' } } });
  });

  test('changes the input density', async ({ page }) => {
    const height = () => page.locator('#field').evaluate((el) => el.shadowRoot!.querySelector('input')!.getBoundingClientRect().height);
    // The padding above and below the text: 8px at LG, 4px at SM, 6px at MD.
    const large = await height();
    await page.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'SM' }).click();
    await expect(page.locator('html')).toHaveClass(/density-sm/);
    await expect.poll(height).toBeLessThan(large);
    expect(Math.round(large - (await height()))).toBe(8);
    await page.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'MD' }).click();
    await expect.poll(async () => Math.round(large - (await height()))).toBe(4);
  });
});
