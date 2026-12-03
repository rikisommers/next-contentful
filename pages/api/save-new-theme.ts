import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../lib/dev-only';
import { LOCALE, allowMethod, getEnvironment, serverError } from '../../lib/contentful/management';

/** Create and publish a new theme entry from `{ name, data }`. Development only. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!allowMethod(req, res, 'POST')) return;
  const { name, data } = (req.body ?? {}) as { name?: unknown; data?: unknown };
  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ message: 'A theme name is required.' });
    return;
  }
  try {
    const environment = await getEnvironment();
    const existing = await environment.getEntries({ content_type: 'theme', 'fields.name': name });
    if (existing.items.length > 0) {
      res.status(400).json({ message: 'Theme name already exists.' });
      return;
    }
    const entry = await environment.createEntry('theme', {
      fields: { name: { [LOCALE]: name }, data: { [LOCALE]: data } },
    });
    await entry.publish();
    res.status(201).json({ message: 'Theme saved successfully', entry });
  } catch (error) {
    serverError(res, 'Error saving theme', error);
  }
}

export default devOnly(handler);
