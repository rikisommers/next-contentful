import { expect, test, type Page } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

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

  test('elements in cells upgrade once, without the table copying them again and again', async ({ page }) => {
    const statuses = page.locator('#statuses');
    await expect(statuses.locator('[data-pf-table-cell] pf-badge')).toHaveCount(2);
    await expect(statuses.locator('[data-pf-table-cell] pf-badge').first()).toBeVisible();
    await expect(statuses.locator('[data-pf-table-cell] pf-badge').first()).toHaveAttribute('impact', 'low');
    // The copies stay the same nodes: nothing reads the table again.
    await statuses.locator('[data-pf-table-cell] pf-badge').first().evaluate((el) => { (el as HTMLElement).dataset.marked = 'yes'; });
    await page.waitForTimeout(300);
    await expect(statuses.locator('[data-pf-table-cell] pf-badge[data-marked]')).toHaveCount(1);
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

  test.describe('cells from plain data', () => {
    /** Adds a table built from a JSON config (no functions), as a page would from a server. */
    const addTable = (page: Page, id: string, config: Record<string, unknown>, attrs: Record<string, string> = {}) =>
      page.evaluate(({ id, config, attrs }) => {
        const table = document.createElement('pf-table') as unknown as HTMLElement & Record<string, unknown>;
        table.id = id;
        for (const [name, value] of Object.entries(attrs)) table.setAttribute(name, value);
        Object.assign(table, JSON.parse(JSON.stringify(config)));
        document.body.append(table);
      }, { id, config, attrs });

    const rowsOf = (page: Page, id: string) =>
      page.locator(`#${id}`).evaluate((el) => (el as unknown as { rows: Array<Record<string, unknown>> }).rows);

    test('a checkbox column: a cell and the heading checkbox write to the rows; a disabled row is left alone', async ({ page }) => {
      await addTable(page, 'checks', {
        columns: [
          { key: 'name', label: 'Host' },
          { key: 'alerts', label: 'Alerts', cell: 'pf-checkbox', headerCheckbox: true, cellFields: { disabled: 'locked' } },
        ],
        rows: [
          { id: 'a', name: 'Atlas', alerts: true },
          { id: 'b', name: 'Beacon', alerts: false },
          { id: 'c', name: 'Cobalt', alerts: false, locked: true },
        ],
      }, { caption: 'Hosts' });
      const table = page.locator('#checks');
      await table.getByRole('checkbox', { name: 'Alerts, Beacon' }).check();
      expect((await lastEvent(page, 'pf-cell-change')).detail).toMatchObject({ key: 'alerts', value: true, previous: false, row: { id: 'b' } });
      expect((await rowsOf(page, 'checks')).map((r) => r.alerts)).toEqual([true, true, false]);
      const head = table.getByRole('checkbox', { name: 'Check Alerts for every row on this page' });
      await expect(head).toBeChecked();
      await head.uncheck();
      expect((await rowsOf(page, 'checks')).map((r) => r.alerts)).toEqual([false, false, false]);
      await expect(table.getByRole('checkbox', { name: 'Alerts, Atlas' })).not.toBeChecked();
      await expect(table.getByRole('checkbox', { name: 'Alerts, Cobalt' })).toBeDisabled();
    });

    test('a radio column keeps one row chosen; a refused change goes back', async ({ page }) => {
      await addTable(page, 'radios', {
        columns: [{ key: 'name', label: 'Route' }, { key: 'primary', label: 'Primary', cell: 'pf-radio' }],
        rows: [{ id: 'a', name: 'North', primary: true }, { id: 'b', name: 'South', primary: false }],
      });
      const table = page.locator('#radios');
      await table.getByRole('radio', { name: 'Primary, South' }).check();
      expect((await rowsOf(page, 'radios')).map((r) => r.primary)).toEqual([false, true]);
      await expect(table.getByRole('radio', { name: 'Primary, North' })).not.toBeChecked();
      await page.locator('#radios').evaluate((el) => el.addEventListener('pf-cell-change', (e) => e.preventDefault(), { once: true }));
      await table.getByRole('radio', { name: 'Primary, North' }).click();
      await expect(table.getByRole('radio', { name: 'Primary, North' })).not.toBeChecked();
      expect((await rowsOf(page, 'radios')).map((r) => r.primary)).toEqual([false, true]);
    });

    test('an inline edit cell writes back; a read-only row offers no Edit button', async ({ page }) => {
      await addTable(page, 'names', {
        columns: [
          { key: 'id', label: 'Id' },
          { key: 'name', label: 'Name', cell: 'pf-inline-edit', cellFields: { readonly: 'fixed' } },
        ],
        rows: [{ id: 'h1', name: 'Atlas' }, { id: 'h2', name: 'Beacon', fixed: true }],
      });
      const table = page.locator('#names');
      await table.getByRole('button', { name: /Edit.*Name, h1/ }).click();
      await table.getByRole('textbox').fill('Atlas 2');
      await page.keyboard.press('Enter');
      expect((await lastEvent(page, 'pf-cell-change')).detail).toMatchObject({ key: 'name', value: 'Atlas 2', previous: 'Atlas' });
      expect((await rowsOf(page, 'names'))[0]!.name).toBe('Atlas 2');
      await expect(table.getByRole('button', { name: /Edit.*Name, h2/ })).toHaveCount(0);
    });

    test('a menu cell, a button cell and a link cell', async ({ page }) => {
      await addTable(page, 'actions', {
        columns: [
          { key: 'name', label: 'Host', cellHref: '#host-{id}' },
          { key: 'state', label: 'State', cellText: '{value} since {since}', cellAction: 'details' },
          {
            key: 'menu', label: 'Actions', sortable: false, cell: 'pf-menu', cellProps: { label: 'Actions' },
            cellChildren: [
              { tag: 'pf-icon', slot: 'trigger', props: { name: 'overflow-menu' } },
              { tag: 'pf-menu-item', text: 'Restart', action: 'restart' },
              { tag: 'pf-menu-item', text: 'Remove {name}', action: 'remove' },
            ],
          },
        ],
        rows: [{ id: 'a', name: 'Atlas', state: 'up', since: 'Monday' }, { id: 'b', name: 'Beacon', state: 'down', since: 'noon' }],
      });
      const table = page.locator('#actions');
      await expect(table.getByRole('link', { name: 'Beacon' })).toHaveAttribute('href', '#host-b');
      await table.getByRole('button', { name: 'down since noon' }).click();
      expect((await lastEvent(page, 'pf-cell-action')).detail).toMatchObject({ action: 'details', key: 'state', row: { id: 'b' } });
      await table.getByRole('button', { name: 'Actions' }).nth(1).click();
      await page.getByRole('menuitem', { name: 'Remove Beacon' }).click();
      expect((await lastEvent(page, 'pf-cell-action')).detail).toMatchObject({ action: 'remove', key: 'menu', row: { id: 'b' } });
      expect(await events(page, 'pf-select')).toHaveLength(0);
    });

    test('mapped values, words for a status, a capacity bar and the date under the relative time', async ({ page }) => {
      await addTable(page, 'looks', {
        columns: [
          { key: 'name', label: 'Host', cell: 'pf-truncate' },
          { key: 'health', label: 'Health', cell: 'pf-health-dot', cellMap: { up: 'good', down: 'critical', '*': 'unknown' } },
          { key: 'state', label: 'State', cell: 'pf-badge', cellMap: { up: { label: 'Up', type: 'success' }, '*': { label: 'Not monitored', plain: true } } },
          { key: 'used', label: 'Disk', cell: 'pf-progress-bar', cellFields: { total: 'size' }, cellValue: 'used', cellProps: { 'show-value': true, thresholds: { warning: 80, error: 95 }, label: 'Disk' } },
          { key: 'seen', label: 'Seen', cell: 'pf-relative-time', cellProps: { 'show-date': true } },
          { key: 'note', label: 'Note' },
        ],
        rows: [
          { id: 'a', name: 'Atlas', health: 'up', state: 'up', used: 30, size: 120, seen: new Date(Date.now() - 3_600_000).toISOString() },
          { id: 'b', name: 'Beacon', health: 'down', state: 'n/a', used: 118, size: 120, seen: new Date(Date.now() - 7_200_000).toISOString(), note: 'Old' },
        ],
      });
      const table = page.locator('#looks');
      await expect(table.locator('pf-health-dot').nth(1)).toHaveAttribute('status', 'critical');
      await expect(table.locator('tbody tr').first()).toContainText('Atlas');
      await expect(table.locator('pf-badge').first()).toHaveAttribute('type', 'success');
      await expect(table.locator('pf-badge').nth(1)).toHaveAttribute('plain', '');
      await expect(table.locator('pf-badge').nth(1)).toContainText('Not monitored');
      await expect(table.locator('pf-progress-bar').first()).toContainText('25%');
      await expect(table.locator('pf-progress-bar').nth(1)).toContainText('98%');
      await expect(table.locator('pf-progress-bar').nth(1).locator('.bar')).toHaveClass(/error/);
      await expect(table.locator('pf-relative-time').first()).toContainText('hour');
      await expect(table.locator('pf-relative-time').first().locator('.date')).toBeVisible();
      await expect(table.locator('tbody tr').first().locator('td').last()).toHaveText('—No value');
    });

    test('a cell tooltip shows on hover', async ({ page }) => {
      await addTable(page, 'tips', {
        columns: [{ key: 'name', label: 'Host' }, { key: 'used', label: 'Disk', cell: 'pf-progress-bar', cellTooltip: '{used} of {size} GB', cellFields: { total: 'size' }, cellValue: 'used', cellProps: { label: 'Disk' } }],
        rows: [{ id: 'a', name: 'Atlas', used: 30, size: 120 }],
      });
      await page.locator('#tips pf-progress-bar').hover();
      await expect(page.getByText('30 of 120 GB')).toBeVisible();
    });

    test('a chip list cell fits its counter to the column as it is resized', async ({ page }) => {
      await addTable(page, 'chips', {
        columns: [
          { key: 'name', label: 'Host', width: 120 },
          { key: 'tags', label: 'Tags', cell: 'pf-chip-list', cellProps: { overflow: true, readonly: true }, width: 420 },
        ],
        rows: [{ id: 'a', name: 'Atlas', tags: ['production', 'web', 'europe', 'primary', 'monitored', 'backed-up'] }],
      }, { resizable: '' });
      const list = page.locator('#chips pf-chip-list');
      const shownChips = () => list.evaluate((el) => [...el.shadowRoot!.querySelectorAll('li')].filter((li) => (li as HTMLElement).offsetParent && li.getBoundingClientRect().width > 0).length);
      await expect.poll(shownChips).toBeGreaterThan(1);
      const wide = await shownChips();
      const handle = page.locator('#chips').getByRole('separator', { name: 'Resize Tags' });
      await handle.focus();
      await page.keyboard.press('Home');
      await expect.poll(shownChips).toBeLessThan(wide);
      await expect(list).toContainText('+');
    });
  });
});
