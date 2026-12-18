import { expect, type Page } from '@playwright/test';

/** Every event the library fires, recorded by `open()` so a spec can read them with `events()`. */
const EVENT_TYPES = [
  'pf-change', 'pf-toggle', 'pf-close', 'pf-select', 'pf-search', 'pf-remove', 'pf-reload', 'pf-reloaded', 'pf-sort', 'pf-filter',
  'pf-page', 'pf-selection-change', 'pf-expand', 'pf-finish', 'pf-in-view', 'pf-resize', 'pf-collapse', 'pf-dismiss',
  'pf-navigate', 'pf-select-point', 'pf-toggle-series', 'pf-activate', 'pf-columns-change', 'pf-page-size', 'pf-export', 'pf-submit', 'pf-cancel', 'pf-column-resize', 'pf-stop', 'pf-new-thread', 'pf-copy', 'pf-vote', 'pf-retry',
  'pf-edit', 'pf-info', 'pf-cell-change', 'pf-cell-action', 'pf-item-change', 'pf-layout-change', 'pf-search-change',
];

export interface RecordedEvent {
  type: string;
  /** The target's id, or its tag when it has none. */
  target: string;
  detail: unknown;
}

/**
 * Opens a component's fixture page (`<name>.e2e.html`) and waits until every `pf-*` tag on it is
 * registered and rendered.
 */
export async function open(page: Page, name: string): Promise<void> {
  await page.addInitScript((types: string[]) => {
    const w = window as unknown as { __pfEvents: unknown[] };
    w.__pfEvents = [];
    for (const type of types) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        const detail = JSON.parse(
          JSON.stringify((event as CustomEvent).detail ?? null, (_k, v) =>
            v instanceof Element ? `<${v.localName}>` : typeof v === 'function' ? undefined : v,
          ),
        );
        w.__pfEvents.push({ type, target: target.id || target.localName, detail });
      }, true);
    }
  }, EVENT_TYPES);
  await page.goto(`${name}.e2e.html`);
  await page.waitForFunction(async () => {
    const tags = [...document.querySelectorAll('*')].filter((el) => el.localName.startsWith('pf-'));
    if (!tags.every((el) => customElements.get(el.localName))) return false;
    await Promise.all(tags.map((el) => (el as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete));
    return true;
  });
}

/** The `pf-*` events fired since the page opened, optionally of one type. */
export async function events(page: Page, type?: string): Promise<RecordedEvent[]> {
  const all = await page.evaluate(() => (window as unknown as { __pfEvents: RecordedEvent[] }).__pfEvents);
  return type ? all.filter((e) => e.type === type) : all;
}

/** Waits for an event of a type to have fired, and returns the latest one. */
export async function lastEvent(page: Page, type: string): Promise<RecordedEvent> {
  await expect.poll(async () => (await events(page, type)).length).toBeGreaterThan(0);
  return (await events(page, type)).at(-1)!;
}

/** Whether an element (by selector, through shadow roots) is an open popover. */
export function popoverOpen(page: Page, host: string, inner: string): Promise<boolean> {
  return page.evaluate(
    ([h, i]) => !!document.querySelector(h)?.shadowRoot?.querySelector(i)?.matches(':popover-open'),
    [host, inner] as const,
  );
}
