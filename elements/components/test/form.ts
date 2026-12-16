import type { Page } from '@playwright/test';

/** The entries a form would submit, as `name=value` pairs. */
export function formEntries(page: Page, selector = '#form'): Promise<string[]> {
  return page.evaluate((s) => [...new FormData(document.querySelector<HTMLFormElement>(s)!)].map(([k, v]) => `${k}=${v}`), selector);
}
