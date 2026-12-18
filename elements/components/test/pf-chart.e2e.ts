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

test.describe('pf-chart, more', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-chart'));

  test('a threshold line across the plot at its value, dated labels cut to the range, a preset height', async ({ page }) => {
    const chart = page.locator('#latency');
    expect(Math.round((await chart.boundingBox())!.height)).toBe(235);
    await expect(chart.locator('svg text', { hasText: 'Mar 2' })).toHaveCount(1);
    await expect(chart.locator('svg text', { hasText: 'Mar 1' })).toHaveCount(0);
    const rule = chart.locator('line.threshold');
    await expect(rule).toHaveCount(1);
    expect(await rule.getAttribute('stroke')).toBe('rgb(220, 38, 38)');
    // The line sits between the 150 and 240 points.
    const y = Number(await rule.getAttribute('y1'));
    const dots = await chart.locator('.dot').evaluateAll((els) => els.map((e) => Number(e.getAttribute('cy'))));
    expect(y).toBeLessThan(Math.max(...dots));
    expect(y).toBeGreaterThan(Math.min(...dots));
    await expect(chart.getByRole('table')).toContainText('Budget');
    await chart.locator('[part="plot"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(chart.locator('[role="status"]')).toHaveText('Mar 2: 180 ms (Budget 200 ms)');
  });

  test('a donut with its own middle and the legend at the right', async ({ page }) => {
    const chart = page.locator('#uptime');
    await expect(chart.locator('.center-value')).toHaveText('99.9%');
    await expect(chart.locator('.center-text')).toHaveText('Uptime');
    const plot = (await chart.locator('[part="plot"]').boundingBox())!;
    const legend = (await chart.locator('[part="legend"]').boundingBox())!;
    expect(legend.x).toBeGreaterThanOrEqual(plot.x + plot.width);
  });
});
