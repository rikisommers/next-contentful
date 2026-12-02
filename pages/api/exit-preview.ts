import type { NextApiRequest, NextApiResponse } from 'next';

/** Leave preview mode and go back to the home page. */
export default function exitPreview(_req: NextApiRequest, res: NextApiResponse) {
  res.clearPreviewData();
  res.redirect(307, '/');
}
