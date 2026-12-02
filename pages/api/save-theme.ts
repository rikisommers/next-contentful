import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../lib/dev-only';
import { allowMethod, saveSettingsField, serverError } from '../../lib/contentful/management';

/** Save the request body as the settings entry's current theme and publish it. Development only. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!allowMethod(req, res, 'POST')) return;
  try {
    await saveSettingsField('currentTheme', req.body);
    res.status(200).json({ message: 'Theme saved successfully' });
  } catch (error) {
    serverError(res, 'Error saving theme', error);
  }
}

export default devOnly(handler);
