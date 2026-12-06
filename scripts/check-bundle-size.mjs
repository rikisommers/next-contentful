#!/usr/bin/env node
// Fails when a page's first-load JavaScript (gzipped) grows past its budget.
// Reads the build manifest of a finished `next build`: a page's first load is its own chunks plus
// _app's and the root runtime. Chunks loaded on demand (theme variants, 3D canvases) are not counted.
// usage: node scripts/check-bundle-size.mjs [dist dir]   (default: $NEXT_DIST_DIR or .next)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = process.argv[2] || process.env.NEXT_DIST_DIR || '.next';
const budgets = JSON.parse(readFileSync(new URL('./bundle-budget.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(join(dist, 'build-manifest.json'), 'utf8'));

const gzipKb = (file) => gzipSync(readFileSync(join(dist, file))).length / 1024;
const shared = [...(manifest.pages['/_app'] || []), ...(manifest.rootMainFiles || [])];

let failed = false;
const rows = Object.entries(budgets).map(([page, budget]) => {
  if (!manifest.pages[page]) {
    failed = true;
    return { page, kb: NaN, budget, ok: false, note: 'not in the build manifest' };
  }
  const files = new Set([...manifest.pages[page], ...shared].filter((f) => f.endsWith('.js')));
  const kb = [...files].reduce((sum, f) => sum + gzipKb(f), 0);
  const ok = kb <= budget;
  if (!ok) failed = true;
  return { page, kb, budget, ok, note: ok ? '' : `over by ${(kb - budget).toFixed(1)} KB` };
});

for (const r of rows) {
  const kb = Number.isNaN(r.kb) ? '   -' : r.kb.toFixed(1).padStart(6);
  process.stdout.write(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.page.padEnd(18)} ${kb} KB gzip  (budget ${r.budget} KB) ${r.note}\n`);
}
if (failed) {
  process.stdout.write('\nFirst-load JavaScript is over budget. Load the new code on demand, or raise the budget in scripts/bundle-budget.json if the growth is intended.\n');
  process.exit(1);
}
