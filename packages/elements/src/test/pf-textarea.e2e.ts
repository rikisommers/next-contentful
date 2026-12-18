import { expect, test } from '@playwright/test';
import { lastEvent, open } from './e2e';
import { formEntries } from './form';

test.describe('pf-textarea', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-textarea'));

  test('grows with its text between min-rows and max-rows, then scrolls', async ({ page }) => {
    const notes = page.getByRole('textbox', { name: 'Notes' });
    const height = () => notes.evaluate((el) => el.getBoundingClientRect().height);
    const two = await height();
    await notes.fill('one\ntwo\nthree');
    const three = await height();
    expect(three).toBeGreaterThan(two);
    await notes.fill('1\n2\n3\n4\n5\n6\n7\n8');
    const capped = await height();
    await notes.fill('1\n2\n3\n4\n5\n6\n7\n8\n9\n10');
    expect(await height()).toBeCloseTo(capped, 0);
    expect(await notes.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  });

  test('fires pf-change and submits its text', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Notes' }).fill('Hello');
    expect((await lastEvent(page, 'pf-change')).detail).toEqual({ value: 'Hello' });
    expect(await formEntries(page)).toEqual(['notes=Hello']);
  });
});
