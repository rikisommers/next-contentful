import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../lib/dev-only';
import { allowMethod, fieldValue, getEnvironment, serverError } from '../../lib/contentful/management';

/** List every saved theme entry. Development only. */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!allowMethod(req, res, 'GET')) return;
  try {
    const environment = await getEnvironment();
    const { items } = await environment.getEntries({ content_type: 'theme' });
    const themes = items.map((item) => ({
      id: item.sys.id,
      name: fieldValue<string>(item, 'name'),
      key: fieldValue<string>(item, 'key'),
      data: fieldValue(item, 'data'),
    }));
    res.status(200).json({ themes });
  } catch (error) {
    serverError(res, 'Error fetching themes', error);
  }
}

export default devOnly(handler);
