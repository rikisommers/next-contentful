import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../../lib/dev-only';
import { isCatalogueId } from '../../../utils/themes/font-catalogue';
import { addFont } from '../../../scripts/lib/fonts-add.mjs';

/**
 * Adds a catalogue font to the site (`{ id }`, a Fontsource id): its files go into public/fonts and
 * it joins the font registry, as `yarn fonts:add` does. The theme editor's catalogue calls it.
 * Development only: it writes to the project's files.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ message: 'Method not allowed' });
    return;
  }
  const id = (req.body as { id?: unknown } | undefined)?.id;
  if (!isCatalogueId(id)) {
    res.status(400).json({ message: 'A catalogue font id is required' });
    return;
  }
  try {
    const result = await addFont(id);
    res.status(200).json(result);
  } catch (error) {
    res.status(502).json({ message: error instanceof Error ? error.message : 'Could not add the font' });
  }
}

export default devOnly(handler);
