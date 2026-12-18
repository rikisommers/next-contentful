import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-chart', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-chart'));

  const plot = (page: Page) => page.getByRole('img', { name: /^Visits\. Bar chart/ });

  test('names the chart and keeps the data as a table', async ({ page }) => {
    await expect(plot(page)).toHaveAccessibleName('Visits. Bar chart, 3 labels, 2 series');
    await expect(page.getByRole('table', { name: 'Visits' }).getByRole('row')).toHaveCount(4);
  });

  test('arrow keys step through the labels, announced and shown in the tooltip; Enter chooses one', async ({ page }) => {
    await plot(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#bars').getByRole('status')).toContainText('Jan');
    await expect(page.locator('#bars [part="tooltip"]')).toContainText('420');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#bars').getByRole('status')).toContainText('Feb');
    await page.keyboard.press('Enter');
    expect((await lastEvent(page, 'pf-select-point')).detail).toMatchObject({ label: 'Feb', values: [{ series: 'Organic', value: 480 }, { series: 'Social', value: 60 }] });
  });

  test('hovering the plot shows the nearest label in the tooltip', async ({ page }) => {
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.6);
    await expect(page.locator('#bars [part="tooltip"]')).toBeVisible();
    await expect(page.locator('#bars [part="tooltip"]')).toContainText('Mar');
  });

  test('a legend button hides and shows its series', async ({ page }) => {
    const social = page.getByRole('button', { name: 'Social' });
    await social.click();
    await expect(social).toHaveAttribute('aria-pressed', 'false');
    expect((await lastEvent(page, 'pf-toggle-series')).detail).toMatchObject({ series: 'Social', visible: false });
    await social.click();
    await expect(social).toHaveAttribute('aria-pressed', 'true');
  });

  test('a palette takes its colours from the chart tokens, and follows a change to them', async ({ page }) => {
    const fills = () => page.locator('#alerts').locator('.slice').evaluateAll((els) => els.map((el) => getComputedStyle(el).fill));
    // Without tokens.css: the literal fallbacks (healthy, warning, critical).
    expect(await fills()).toEqual(['rgb(160, 222, 30)', 'rgb(255, 193, 7)', 'rgb(244, 67, 54)']);
    await page.addStyleTag({ content: ':root { --chart-alert-3: rgb(1, 2, 3); }' });
    await expect.poll(async () => (await fills())[2]).toBe('rgb(1, 2, 3)');
  });
});
