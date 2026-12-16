import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../../../lib/dev-only';
import { FONTS } from '../../../../utils/themes/fonts';

/** The files of the registry's trial fonts: the only paths this route serves. */
const TRIAL_FILES = new Set(
  Object.values(FONTS as Record<string, { license: string; faces: { files: string[] }[] }>)
    .filter((font) => font.license === 'trial')
    .flatMap((font) => font.faces.flatMap((face) => face.files))
);

const TYPES: Record<string, string> = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

/**
 * Serves trial font files from styles/fonts/trial in development, so the theme editor can preview
 * them. Their licences don't cover a public site: they are outside public/ and never deployed.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const parts = req.query.file;
  const file = Array.isArray(parts) ? parts.join('/') : String(parts ?? '');
  if (!TRIAL_FILES.has(file)) {
    res.status(404).end();
    return;
  }
  const body = await readFile(join(process.cwd(), 'styles/fonts/trial', file));
  res.setHeader('Content-Type', TYPES[file.split('.').pop() ?? ''] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(body);
}

export default devOnly(handler);
