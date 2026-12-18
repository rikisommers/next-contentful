import { expect, test, type Page } from '@playwright/test';
import { lastEvent, open } from './e2e';

test.describe('pf-table', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-table'));

  // The cells slot the page's own cells; each row's checkbox is named after its first cell.
  const names = (page: Page) =>
    page.getByRole('table', { name: 'Projects' }).getByRole('checkbox', { name: /^Select (?!all)/ })
      .evaluateAll((boxes) => boxes.map((b: Element) => b.getAttribute('aria-label')!.replace(/^Select /, '')));

  test('sorts by a column, up, down and back to as written', async ({ page }) => {
    const users = page.getByRole('columnheader', { name: 'Users' });
    await users.getByRole('button').click();
    await expect(users).toHaveAttribute('aria-sort', 'ascending');
    expect(await names(page)).toEqual(['Delta', 'Beacon', 'Ember']);
    expect((await lastEvent(page, 'pf-sort')).detail).toMatchObject({ key: 'users', direction: 'ascending' });
    await users.getByRole('button').click();
    await expect(users).toHaveAttribute('aria-sort', 'descending');
    expect(await names(page)).toEqual(['Cobalt', 'Atlas', 'Ember']);
    await users.getByRole('button').click();
    expect(await names(page)).toEqual(['Atlas', 'Beacon', 'Cobalt']);
  });

  test('filters rows as you type', async ({ page }) => {
    await page.getByRole('searchbox', { name: 'Filter rows' }).fill('elt');
    await expect.poll(() => names(page)).toEqual(['Delta']);
    expect((await lastEvent(page, 'pf-filter')).detail).toMatchObject({ filter: 'elt' });
  });

  test('pages through the rows', async ({ page }) => {
    const projects = page.locator('#projects');
    await projects.getByRole('button', { name: 'Next page' }).click();
    expect(await names(page)).toEqual(['Delta', 'Ember']);
    await expect(projects.getByText('Page 2 of 2')).toBeVisible();
    await expect(projects.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect((await lastEvent(page, 'pf-page')).detail).toMatchObject({ page: 2 });
  });

  test('selects rows one by one and all at once', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Select Beacon' }).check();
    expect((await lastEvent(page, 'pf-selection-change')).detail).toMatchObject({ selected: ['b'] });
    const projects = page.locator('#projects');
    const all = projects.getByRole('checkbox', { name: 'Select all rows on this page' });
    expect(await all.evaluate((el: HTMLInputElement) => el.indeterminate)).toBe(true);
    await all.check();
    const picked = (await lastEvent(page, 'pf-selection-change')).detail as { selected: string[]; scope: string; count: number };
    expect([...picked.selected].sort()).toEqual(['a', 'b', 'c']);
    expect(picked).toMatchObject({ scope: 'explicit', count: 3 });
    // The whole page is selected and more rows match: the bar offers them all.
    await expect(projects.locator('.bar')).toContainText('3 rows selected');
    await projects.getByRole('button', { name: 'Select all 5 rows' }).click();
    expect((await lastEvent(page, 'pf-selection-change')).detail).toMatchObject({ scope: 'all-matching', count: 5 });
    await expect(projects.locator('.bar')).toContainText('All 5 rows selected');
    await projects.getByRole('button', { name: 'Clear selection' }).click();
    expect((await lastEvent(page, 'pf-selection-change')).detail).toMatchObject({ selected: [], scope: 'none' });
    await expect(all).not.toBeChecked();
  });

  test('hides and moves columns from the Columns panel', async ({ page }) => {
    const teams = page.getByRole('table', { name: 'Teams' });
    const headings = () => teams.getByRole('columnheader').allTextContents().then((t) => t.map((s) => s.trim()));
    await page.locator('#tools').getByRole('button', { name: 'Columns' }).click();
    const panel = page.getByRole('dialog', { name: 'Columns' });
    await expect(panel).toBeVisible();
    await panel.getByRole('checkbox', { name: 'Lead' }).uncheck();
    expect(await headings()).toEqual(['Team', 'Size']);
    expect((await lastEvent(page, 'pf-columns-change')).detail).toMatchObject({ hidden: ['lead'] });
    await panel.getByRole('button', { name: 'Move Size up' }).click();
    await panel.getByRole('button', { name: 'Move Size up' }).click();
    expect(await headings()).toEqual(['Size', 'Team']);
    await panel.getByRole('checkbox', { name: 'Team' }).uncheck();
    await expect(panel.getByRole('checkbox', { name: 'Size' })).toBeDisabled();
    await panel.getByRole('button', { name: 'Show all, as written' }).click();
    expect(await headings()).toEqual(['Team', 'Lead', 'Size']);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('downloads the rows as CSV, every page, in the columns shown', async ({ page }) => {
    await page.locator('#tools').evaluate((el) => { (el as unknown as { hiddenColumns: string[] }).hiddenColumns = ['lead']; });
    const download = page.waitForEvent('download');
    await page.locator('#tools').getByRole('button', { name: 'Export CSV' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('teams.csv');
    const text = await new Promise<string>((resolve, reject) => {
      file.createReadStream().then((stream) => {
        let body = '';
        stream.on('data', (chunk) => (body += chunk));
        stream.on('end', () => resolve(body));
        stream.on('error', reject);
      }, reject);
    });
    expect(text).toBe('Team,Size\r\nDesign,6\r\n"Platform, ""core""",9\r\nGrowth,4\r\n');
  });

  test('changes the page size', async ({ page }) => {
    const teams = page.getByRole('table', { name: 'Teams' });
    await expect(teams.getByRole('row')).toHaveCount(3);
    await page.locator('#tools').getByRole('combobox', { name: 'Rows per page' }).selectOption('5');
    await expect(teams.getByRole('row')).toHaveCount(4);
    expect((await lastEvent(page, 'pf-page-size')).detail).toMatchObject({ pageSize: 5 });
  });

  test('resizes a column by dragging its handle', async ({ page }) => {
    const wide = page.locator('#wide');
    const heading = wide.getByRole('columnheader', { name: 'Region' });
    const before = (await heading.boundingBox())!.width;
    const handle = wide.getByRole('separator', { name: 'Resize Region' });
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Math.round((await heading.boundingBox())!.width)).toBe(Math.round(before + 60));
    expect((await lastEvent(page, 'pf-column-resize')).detail).toMatchObject({ key: 'region', width: Math.round(before + 60) });
    await handle.focus();
    await page.keyboard.press('Enter');
    await expect(handle).toHaveAttribute('aria-valuetext', 'Fits its content');
  });

  test('keeps pinned columns in place when scrolling sideways', async ({ page }) => {
    const wide = page.locator('#wide');
    const region = wide.getByRole('cell', { name: 'North', exact: true });
    const q1 = wide.getByRole('cell', { name: '1,200' });
    const start = (await region.boundingBox())!.x;
    const q1Start = (await q1.boundingBox())!.x;
    await wide.getByRole('region', { name: 'Regions' }).evaluate((el) => { el.scrollLeft = 120; });
    await expect.poll(async () => Math.round((await region.boundingBox())!.x)).toBe(Math.round(start));
    expect(Math.round((await q1.boundingBox())!.x)).toBeLessThan(Math.round(q1Start));
    // The checkbox column is pinned too, and the region sits right after it.
    const box = (await wide.getByRole('checkbox', { name: 'Select North' }).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(start);
  });

  test('a column\'s render draws script cells, and sorting still uses the value', async ({ page }) => {
    await page.evaluate(() => {
      const table = document.createElement('pf-table') as unknown as HTMLElement & Record<string, unknown>;
      table.id = 'drawn';
      table.setAttribute('caption', 'Storage');
      table.columns = [
        { key: 'name', label: 'Volume' },
        { key: 'used', label: 'Used', type: 'number', render: (value: unknown) => {
          const meter = document.createElement('progress');
          meter.max = 100;
          meter.value = value as number;
          meter.setAttribute('aria-label', `${value}% used`);
          return meter;
        } },
      ];
      table.rows = [{ id: 'a', name: 'Archive', used: 92 }, { id: 'b', name: 'Media', used: 41 }];
      document.body.append(table);
    });
    const drawn = page.locator('#drawn');
    await expect(drawn.getByRole('progressbar', { name: '92% used' })).toBeVisible();
    await drawn.getByRole('button', { name: 'Used' }).click();
    await expect(drawn.getByRole('progressbar')).toHaveCount(2);
    await expect(drawn.getByRole('progressbar').first()).toHaveAccessibleName('41% used');
  });

  test('a table from a JSON config: elements draw the cells, sorting uses the values', async ({ page }) => {
    await page.evaluate(() => {
      const config = {
        columns: [
          { key: 'name', label: 'Volume' },
          { key: 'checked', label: 'Checked', type: 'date', cell: 'pf-relative-time', cellProps: { format: 'date' } },
        ],
        data: { items: [{ _id: 'v1', name: 'Media', checked: '2026-01-05' }, { _id: 'v2', name: 'Archive', checked: '2025-11-20' }] },
      };
      const table = document.createElement('pf-table') as unknown as HTMLElement & Record<string, unknown>;
      table.id = 'configured';
      table.setAttribute('caption', 'Volumes');
      table.setAttribute('row-id-field', '_id');
      Object.assign(table, JSON.parse(JSON.stringify(config)));
      document.body.append(table);
    });
    const table = page.locator('#configured');
    await expect(table.locator('tbody pf-relative-time')).toHaveCount(2);
    expect(await table.locator('tbody pf-relative-time').first().evaluate((el) => (el as HTMLElement & { datetime: string }).datetime)).toBe('2026-01-05');
    await table.getByRole('button', { name: 'Checked' }).click();
    await expect(table.locator('tbody tr').first()).toContainText('Archive');
  });

  test('cells whose elements take their text from attributes sort and filter, defined late, without looping', async ({ page }) => {
    const table = page.locator('#attrs');
    await expect(table.locator('[data-pf-table-cell] x-site[data-ready]')).toHaveCount(3);
    const order = () => table.locator('[data-pf-table-cell] x-site').evaluateAll((els) =>
      els.filter((el) => el.closest<HTMLElement>('[data-pf-table-cell]')!.assignedSlot)
        .map((el) => ({ name: el.getAttribute('name'), y: el.getBoundingClientRect().y }))
        .sort((a, b) => a.y - b.y).map((e) => e.name));
    await table.getByRole('button', { name: 'Site' }).click();
    await expect.poll(order).toEqual(['Central', 'North', 'South']);
    await table.evaluate((el) => { (el as HTMLElement & { filter: string }).filter = 'Offline'; });
    await expect.poll(async () => (await order()).length).toBe(1);
    expect(await order()).toEqual(['Central']);
  });
});
