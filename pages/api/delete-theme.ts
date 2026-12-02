import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../lib/dev-only';
import { allowMethod, getEnvironment, serverError } from '../../lib/contentful/management';

/** Unpublish and delete the theme entry `?id=`. Development only. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!allowMethod(req, res, 'DELETE')) return;
  const { id } = req.query;
  if (typeof id !== 'string' || !id) {
    res.status(400).json({ message: 'An entry id is required' });
    return;
  }
  try {
    let entry = await (await getEnvironment()).getEntry(id);
    if (entry.sys.contentType.sys.id !== 'theme') {
      res.status(400).json({ message: 'Only theme entries can be deleted here' });
      return;
    }
    if (entry.isPublished()) entry = await entry.unpublish();
    await entry.delete();
    res.status(200).json({ message: 'Theme deleted successfully' });
  } catch (error) {
    serverError(res, 'Error deleting theme', error);
  }
}

export default devOnly(handler);
