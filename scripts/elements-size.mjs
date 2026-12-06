/**
 * Builds the Lit elements as one standalone ES module (what a page outside the site, such as an
 * MCP view, would load) and reports its size. Fails above the budget in KB gzip.
 * Usage: node scripts/elements-size.mjs [--out dir]
 */
import { build } from 'vite';
import { readFileSync, mkdtempSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BUDGET_KB = 30;
const outIndex = process.argv.indexOf('--out');
const outDir = outIndex > 0 ? process.argv[outIndex + 1] : mkdtempSync(join(tmpdir(), 'pf-elements-'));

await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    lib: { entry: 'elements/index.ts', formats: ['es'], fileName: () => 'pf-elements.js' },
    minify: true,
  },
});

const file = join(outDir, 'pf-elements.js');
const bytes = readFileSync(file);
const kb = (n) => (n / 1024).toFixed(1);
const gzip = gzipSync(bytes).length;
process.stdout.write(`pf-elements.js: ${kb(bytes.length)} KB, ${kb(gzip)} KB gzip (budget ${BUDGET_KB} KB) -> ${file}\n`);
if (gzip / 1024 > BUDGET_KB) {
  process.stderr.write(`Over budget by ${kb(gzip - BUDGET_KB * 1024)} KB\n`);
  process.exit(1);
}
