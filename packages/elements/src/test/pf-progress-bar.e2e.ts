import { expect, test } from '@playwright/test';
import { open } from './e2e';

test.describe('pf-progress-bar', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-progress-bar'));

  test('a progressbar named by its slotted label, filled to its value', async ({ page }) => {
    const bar = page.getByRole('progressbar', { name: 'Uploading' });
    await expect(bar).toHaveAttribute('aria-valuenow', '40');
    const ratio = await page.locator('#upload').evaluate((el) => {
      const root = el.shadowRoot!;
      return root.querySelector('.fill')!.getBoundingClientRect().width / root.querySelector('.track')!.getBoundingClientRect().width;
    });
    expect(ratio).toBeCloseTo(0.4, 1);
  });

  test('clamps the value, and an unknown amount has no value', async ({ page }) => {
    await expect(page.getByRole('progressbar', { name: 'Over' })).toHaveAttribute('aria-valuenow', '100');
    const busy = page.getByRole('progressbar', { name: 'Loading', exact: true });
    await expect(busy).not.toHaveAttribute('aria-valuenow');
    await expect(busy).toHaveAttribute('aria-busy', 'true');
  });

  test('steps: earlier ones complete, the current one in the status colour', async ({ page }) => {
    await expect(page.getByRole('progressbar', { name: 'Firmware update' })).toHaveAttribute('aria-valuemax', '4');
    const steps = await page.locator('#steps').evaluate((el) =>
      [...el.shadowRoot!.querySelectorAll('.step')].map((s) => [s.getAttribute('data-state'), getComputedStyle(s).backgroundColor]));
    expect(steps.map(([state]) => state)).toEqual(['complete', 'complete', 'current', 'pending']);
    expect(steps[2][1]).not.toBe(steps[0][1]);
    expect(steps[2][1]).not.toBe(steps[3][1]);
  });
});
