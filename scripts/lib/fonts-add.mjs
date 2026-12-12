/**
 * Adds a font from the Fontsource catalogue (open-licence fonts, Google Fonts among them) to the
 * site: downloads its Latin files and licence into public/fonts/<id>/, adds an entry to the registry
 * (utils/themes/fonts.ts) and its fallback overrides (utils/themes/font-metrics.ts).
 *
 * Used by `yarn fonts:add <id>` and by the theme editor's catalogue (pages/api/fonts/add.ts, dev only).
 * Pages then serve the files themselves: no requests to a font service.
 * @module scripts/lib/fonts-add
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATALOGUE_API,
  CATALOGUE_FILES,
  catalogueLicenceUrl,
  isCatalogueId,
  registryCategory,
  registryKey,
  registryLicense,
} from '../../utils/themes/font-catalogue.ts';
import { fallbackOverrides, fontMetrics, SYSTEM_FALLBACK_METRICS } from './font-metrics.mjs';


/**
 * The faces to download: the variable weight axis when there is one (one file per style), else the
 * regular and bold weights (or the nearest to regular).
 */
export function plannedFaces(meta, { variable = meta.variable } = {}) {
  const styles = ['normal', 'italic'].filter((style) => meta.styles.includes(style));
  const min = Math.min(...meta.weights);
  const max = Math.max(...meta.weights);
  if (variable && min < max) {
    return styles.map((style) => ({
      url: `${CATALOGUE_FILES}/${meta.id}:vf@latest/latin-wght-${style}.woff2`,
      file: `${meta.id}/${meta.id}-latin-wght-${style}.woff2`,
      weight: `${min} ${max}`,
      style,
    }));
  }
  const weights = meta.weights.filter((w) => w === 400 || w === 700);
  if (weights.length === 0) weights.push([...meta.weights].sort((a, b) => Math.abs(a - 400) - Math.abs(b - 400))[0]);
  return weights.flatMap((weight) =>
    styles.map((style) => ({
      url: `${CATALOGUE_FILES}/${meta.id}@latest/latin-${weight}-${style}.woff2`,
      file: `${meta.id}/${meta.id}-latin-${weight}-${style}.woff2`,
      weight: String(weight),
      style,
    }))
  );
}

const quote = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** The registry entry's source text. */
export function registryEntry(key, def) {
  const face = (f) =>
    `{ files: [${quote(f.file)}], weight: ${quote(f.weight)}${f.style === 'italic' ? ", style: 'italic'" : ''} }`;
  const head = `label: ${quote(def.label)}, category: ${quote(def.category)}, license: ${quote(def.license)}`;
  if (def.faces.length === 1) return `  ${key}: { ${head}, faces: [${face(def.faces[0])}] },\n`;
  return `  ${key}: {\n    ${head.split(', ').join(',\n    ')},\n    faces: [\n${def.faces.map((f) => `      ${face(f)},\n`).join('')}    ],\n  },\n`;
}

/** The overrides line in font-metrics.ts (the format scripts/font-metrics.mjs writes). */
export const metricsEntry = (key, o) =>
  `  ${key}: { sizeAdjust: ${o.sizeAdjust}, ascent: ${o.ascent}, descent: ${o.descent}, lineGap: ${o.lineGap} },\n`;

const REGISTRY_END = '} satisfies Record<string, FontDef>;';

async function download(url, fetchImpl) {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Adds catalogue font `id` under `root` (the project folder). Returns its registry key, and `added:
 * false` when the registry already has it (nothing is downloaded then).
 */
export async function addFont(id, { root = process.cwd(), fetchImpl = fetch } = {}) {
  if (!isCatalogueId(id)) throw new Error(`Not a catalogue id: ${id}`);
  const key = registryKey(id);
  const registryPath = join(root, 'utils/themes/fonts.ts');
  const metricsPath = join(root, 'utils/themes/font-metrics.ts');
  const registry = readFileSync(registryPath, 'utf8');
  if (new RegExp(`\\n  ${key}: \\{`).test(registry)) return { key, added: false };
  if (!registry.includes(REGISTRY_END)) throw new Error('The registry has no end marker');

  const res = await fetchImpl(`${CATALOGUE_API}/${id}`);
  if (!res.ok) throw new Error(res.status === 404 ? `No catalogue font "${id}"` : `Catalogue: ${res.status}`);
  const meta = await res.json();
  if (!meta.subsets?.includes('latin')) throw new Error(`${meta.family} has no Latin subset`);

  const license = registryLicense(meta.license);
  if (license === 'unknown') throw new Error(`${meta.family}: licence ${meta.license} isn't an open licence`);
  const category = registryCategory(meta.category);
  let faces = plannedFaces(meta);
  let files;
  try {
    files = await Promise.all(faces.map((f) => download(f.url, fetchImpl)));
  } catch (error) {
    // Some variable fonts vary other axes only and have no weight-axis file: take the static weights.
    if (!meta.variable) throw error;
    faces = plannedFaces(meta, { variable: false });
    files = await Promise.all(faces.map((f) => download(f.url, fetchImpl)));
  }
  const licenceText = await download(catalogueLicenceUrl(id), fetchImpl);

  const dir = join(root, 'public/fonts', id);
  mkdirSync(dir, { recursive: true });
  faces.forEach((f, i) => writeFileSync(join(root, 'public/fonts', f.file), files[i]));
  writeFileSync(join(dir, license === 'ofl' ? 'OFL.txt' : 'LICENSE.txt'), licenceText);

  const overrides = fallbackOverrides(fontMetrics(files[0]), SYSTEM_FALLBACK_METRICS[category]);
  const entry = registryEntry(key, { label: meta.family, category, license, faces });
  writeFileSync(registryPath, registry.replace(REGISTRY_END, `${entry}${REGISTRY_END}`));
  const metrics = readFileSync(metricsPath, 'utf8');
  const end = metrics.lastIndexOf('};');
  writeFileSync(metricsPath, `${metrics.slice(0, end)}${metricsEntry(key, overrides)}${metrics.slice(end)}`);
  return { key, added: true, family: meta.family, files: faces.map((f) => f.file) };
}
