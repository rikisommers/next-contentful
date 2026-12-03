/**
 * Contentful Management API helpers for the development-only theme editor routes.
 * @module lib/contentful/management
 */
import { createClient, type Entry, type Environment } from 'contentful-management';
import type { NextApiRequest, NextApiResponse } from 'next';

const LOCALE = 'en-US';

/** The `master` (or `CONTENTFUL_ENVIRONMENT`) environment of the configured space. */
export async function getEnvironment(): Promise<Environment> {
  const { CONTENTFUL_MANAGEMENT_TOKEN, CONTENTFUL_SPACE_ID, CONTENTFUL_ENVIRONMENT } = process.env;
  if (!CONTENTFUL_MANAGEMENT_TOKEN) throw new Error('CONTENTFUL_MANAGEMENT_TOKEN is not defined');
  if (!CONTENTFUL_SPACE_ID) throw new Error('CONTENTFUL_SPACE_ID is not defined');
  const space = await createClient({ accessToken: CONTENTFUL_MANAGEMENT_TOKEN }).getSpace(CONTENTFUL_SPACE_ID);
  return space.getEnvironment(CONTENTFUL_ENVIRONMENT || 'master');
}

/** Read a field's value in the default locale. */
export function fieldValue<T = unknown>(entry: Entry, field: string): T | undefined {
  return entry.fields[field]?.[LOCALE] as T | undefined;
}

/** The first `settings` entry, or `null` when there is none. */
export async function getSettingsEntry(environment: Environment): Promise<Entry | null> {
  const { items } = await environment.getEntries({ content_type: 'settings', limit: 1 });
  return items[0] ?? null;
}

/** Write one field of the settings entry (creating the entry if missing) and publish it. */
export async function saveSettingsField(field: string, value: unknown): Promise<void> {
  const environment = await getEnvironment();
  const entry =
    (await getSettingsEntry(environment)) ??
    (await environment.createEntry('settings', { fields: { sitetitle: { [LOCALE]: 'Site Settings' } } }));
  entry.fields[field] = { ...(entry.fields[field] ?? {}), [LOCALE]: value };
  const updated = await entry.update();
  await updated.publish();
}

/** Reply 405 unless the request uses `method`. Returns true when the request may continue. */
export function allowMethod(req: NextApiRequest, res: NextApiResponse, method: string): boolean {
  if (req.method === method) return true;
  res.setHeader('Allow', [method]);
  res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  return false;
}

/** Log a failed route and reply 500 with the error message (development only, so no stack). */
export function serverError(res: NextApiResponse, context: string, error: unknown): void {
  console.error(`${context}:`, error);
  res.status(500).json({ message: context, error: error instanceof Error ? error.message : String(error) });
}

export { LOCALE };
