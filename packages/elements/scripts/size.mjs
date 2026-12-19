/**
 * Builds the Lit elements as standalone ES modules, one entry per component (what a page outside
 * the site, such as an MCP view, loads), with Lit and the shared helpers split into chunks they
 * share. Reports what each entry costs to load (the entry plus every chunk it imports, gzip) and
 * fails when one is over its budget. `pf-elements.js` (everything) is built too, for pages that
 * want one file; it is reported, not budgeted.
 * Usage: node scripts/size.mjs [--out dir] [--entry name=path …]
 * `--entry` adds an entry (a path from the working folder): the site adds `pf-page` and its own
 * `pf-elements` (the library and the site's blocks) from the repo root (`yarn size:elements`).
 */
import { build } from 'vite';
import { mkdtempSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

/**
 * KB gzip a page pays to load one entry, including the shared chunks. Light-DOM elements need only Lit's
 * reactive base; self-contained components (and pf-page) load its template renderer too.
 */
const BUDGET_KB = { 'light-dom': 8, component: 23, 'pf-page': 30 };

const COMPONENTS = [
  'pf-button', 'pf-slider', 'pf-tabs', 'pf-grid-picker', 'pf-joystick', 'pf-dialog', 'pf-toaster',
  'pf-ticker', 'pf-popover', 'pf-tile', 'pf-message', 'pf-tooltip', 'pf-relative-time', 'pf-section-nav', 'pf-sidebar', 'pf-resizable',
  'pf-menu', 'pf-removable-chip', 'pf-reload-button', 'pf-search', 'pf-input', 'pf-input-number', 'pf-input-date', 'pf-input-time', 'pf-input-color', 'pf-textarea', 'pf-inline-edit', 'pf-checkbox', 'pf-checkbox-group', 'pf-radio', 'pf-radio-group', 'pf-toggle-switch', 'pf-breadcrumb', 'pf-progress-bar', 'pf-accordion', 'pf-loading', 'pf-card', 'pf-header', 'pf-badge', 'pf-avatar', 'pf-empty-state', 'pf-list-item', 'pf-layout', 'pf-src-dest', 'pf-truncate', 'pf-title-subtitle', 'pf-badge-count', 'pf-chip', 'pf-description-list', 'pf-skeleton', 'pf-control-group', 'pf-select', 'pf-table', 'pf-filter-form', 'pf-chart', 'pf-tree', 'pf-list-selector', 'pf-nav-list', 'pf-stepper', 'pf-time-range-picker', 'pf-prompt-container', 'pf-prompt-thread', 'pf-prompt-input', 'pf-prompt-message', 'pf-token-editor',
  'pf-button-group',
  'pf-gauge', 'pf-trend',
  'pf-health-dot', 'pf-signal-strength', 'pf-status-bar',
  'pf-icon',
  'pf-dashboard',
  'pf-chip-list',
  'pf-canvas',
];
const src = fileURLToPath(new URL('../src/', import.meta.url));
const extra = process.argv.flatMap((arg, i) => (process.argv[i - 1] === '--entry' ? [arg.split('=')] : []));
const entries = {
  ...Object.fromEntries(COMPONENTS.map((name) => [name, join(src, `${name}.ts`)])),
  'pf-elements': join(src, 'index.ts'),
  ...Object.fromEntries(extra.map(([name, path]) => [name, resolve(path)])),
};

const outIndex = process.argv.indexOf('--out');
const outDir = outIndex > 0 ? process.argv[outIndex + 1] : mkdtempSync(join(tmpdir(), 'pf-elements-'));

const result = await build({
  configFile: false,
  logLevel: 'warn',
  mode: 'production',
  // Lit's production files (its exports otherwise resolve to the larger development build here).
  resolve: { conditions: ['module', 'browser', 'production'] },
  build: {
    outDir,
    emptyOutDir: true,
    lib: { entry: entries, formats: ['es'] },
    rolldownOptions: {
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        // Lit in two parts: every element needs ReactiveElement; only self-contained components
        // (and the site's blocks) need the template renderer, so light-DOM elements don't load it.
        codeSplitting: {
          groups: [
            { name: 'reactive-element', test: /node_modules[\\/]@lit[\\/]reactive-element/, priority: 2 },
            { name: 'lit-html', test: /node_modules[\\/](lit-html|lit-element|lit)[\\/]/, priority: 1 },
          ],
        },
      },
    },
    minify: true,
  },
});

const output = (Array.isArray(result) ? result[0] : result).output.filter((file) => file.type === 'chunk');
const byName = new Map(output.map((chunk) => [chunk.fileName, chunk]));
const gzip = new Map(output.map((chunk) => [chunk.fileName, gzipSync(chunk.code).length]));
const kb = (n) => (n / 1024).toFixed(1);

/** The entry and every chunk it imports, directly or not (dynamic imports load later, so not counted). */
function closure(fileName, seen = new Set()) {
  if (seen.has(fileName)) return seen;
  seen.add(fileName);
  for (const dep of byName.get(fileName)?.imports ?? []) closure(dep, seen);
  return seen;
}

let failed = false;
const rows = [];
for (const name of Object.keys(entries)) {
  const files = closure(`${name}.js`);
  const total = [...files].reduce((sum, file) => sum + gzip.get(file), 0);
  const renders = [...files].some((file) => file.startsWith('chunks/lit-html-'));
  const tier = BUDGET_KB[name] !== undefined ? name : renders ? 'component' : 'light-dom';
  const budget = name === 'pf-elements' ? undefined : BUDGET_KB[tier];
  const over = budget !== undefined && total / 1024 > budget;
  failed ||= over;
  rows.push(`${over ? 'OVER' : 'ok  '}  ${name.padEnd(16)} ${kb(total).padStart(5)} KB gzip  ${budget === undefined ? '(everything; no budget)' : `(${tier} budget ${budget} KB)`}  ${files.size} file${files.size === 1 ? '' : 's'}`);
}
process.stdout.write(`${rows.join('\n')}\n-> ${outDir}\n`);
if (failed) {
  process.stderr.write('An entry is over its budget.\n');
  process.exit(1);
}
