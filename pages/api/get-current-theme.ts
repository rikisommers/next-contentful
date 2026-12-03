import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../lib/dev-only';
import { allowMethod, fieldValue, getEnvironment, getSettingsEntry, serverError } from '../../lib/contentful/management';

/** Return the theme saved on the settings entry. Development only. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!allowMethod(req, res, 'GET')) return;
  try {
    const entry = await getSettingsEntry(await getEnvironment());
    if (!entry) {
      res.status(404).json({ message: 'No settings entry found' });
      return;
    }
    res.status(200).json({ currentTheme: fieldValue(entry, 'currentTheme') ?? null });
  } catch (error) {
    serverError(res, 'Error fetching current theme', error);
  }
}

export default devOnly(handler);
