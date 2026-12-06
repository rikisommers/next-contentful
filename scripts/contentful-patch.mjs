#!/usr/bin/env node
/**
 * Edit Contentful entries as drafts. `publish`, `unpublish` and `archive` act only on the ids
 * given; run them only when the user asks. Nothing here deletes.
 *
 *   node --env-file=.env.local scripts/contentful-patch.mjs list <contentTypeId> [--fields=a,b]
 *   node --env-file=.env.local scripts/contentful-patch.mjs show <entryId> [...] [--full]
 *   node --env-file=.env.local scripts/contentful-patch.mjs apply <patch.json> [--dry-run]
 *   node --env-file=.env.local scripts/contentful-patch.mjs publish <entryId> [...]
 *   node --env-file=.env.local scripts/contentful-patch.mjs unpublish <entryId> [...] [--dry-run]
 *   node --env-file=.env.local scripts/contentful-patch.mjs archive <entryId> [...] [--dry-run]   (unpublishes first; reversible)
 *   node --env-file=.env.local scripts/contentful-patch.mjs add-field <contentTypeId> <field.json> [--dry-run]
 *
 * add-field adds one new field to a content type and activates (publishes) the content type so the
 * field appears in the editor and the GraphQL API. It never changes or removes existing fields and
 * refuses a field id that already exists. field.json is a Contentful field definition plus an
 * optional "helpText" for the editor:
 *   { "id": "x", "name": "X", "type": "Symbol", "validations": [{ "in": ["a", "b"] }], "helpText": "..." }
 *
 * patch.json: [{ "entry": "<id>", "set": { "<field>": <value> }, "unset": ["<field>"], "addTags": ["<tagId>"], "removeTags": ["<tagId>"] }]
 * Values are written to the en-US locale. A published entry becomes "changed" until someone
 * publishes it in Contentful. Reads CONTENTFUL_SPACE_ID, CONTENTFUL_MANAGEMENT_TOKEN and optional
 * CONTENTFUL_ENVIRONMENT from the environment; the token is never printed.
 */
import { readFileSync } from 'node:fs';
import contentful from 'contentful-management';

const LOCALE = 'en-US';
const [cmd, ...args] = process.argv.slice(2);

function fail(msg) {
  process.stderr.write(`${msg}\n`);
  process.exit(1);
}

const out = (line = '') => process.stdout.write(`${line}\n`);
const FULL = process.argv.includes('--full');
const fieldsArg = process.argv.find((a) => a.startsWith('--fields='));
const FIELDS = fieldsArg ? fieldsArg.slice(9).split(',').filter(Boolean) : [];
const short = (v) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s === undefined ? '(empty)' : !FULL && s.length > 200 ? `${s.slice(0, 200)}…` : s;
};
const state = (e) =>
  e.sys.archivedVersion ? 'archived' : !e.sys.publishedVersion ? 'draft' : e.sys.version > e.sys.publishedVersion + 1 ? 'changed' : 'published';

async function connect() {
  const { CONTENTFUL_SPACE_ID, CONTENTFUL_MANAGEMENT_TOKEN, CONTENTFUL_ENVIRONMENT } = process.env;
  if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_MANAGEMENT_TOKEN) {
    fail('CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_TOKEN must be set (run with --env-file=.env.local)');
  }
  const space = await contentful.createClient({ accessToken: CONTENTFUL_MANAGEMENT_TOKEN }).getSpace(CONTENTFUL_SPACE_ID);
  const env = await space.getEnvironment(CONTENTFUL_ENVIRONMENT || 'master');
  return { env, link: (id) => `https://app.contentful.com/spaces/${CONTENTFUL_SPACE_ID}/entries/${id}` };
}

async function show(ids) {
  if (!ids.length) fail('usage: show <entryId> [...]');
  const { env, link } = await connect();
  for (const id of ids) {
    const e = await env.getEntry(id);
    out(`${id}  ${e.sys.contentType.sys.id}  ${state(e)}  ${link(id)}`);
    for (const [field, byLocale] of Object.entries(e.fields)) out(`  ${field}: ${short(byLocale[LOCALE])}`);
    out();
  }
}

async function list(type) {
  if (!type) fail('usage: list <contentTypeId>');
  const { env } = await connect();
  const { items } = await env.getEntries({ content_type: type, limit: 200 });
  for (const e of items) {
    const tags = e.metadata?.tags?.map((t) => t.sys.id).join(',') || '-';
    const extra = FIELDS.map((f) => `${f}=${short(e.fields[f]?.[LOCALE] ?? '')}`).join('  ');
    out(`${e.sys.id}  ${state(e)}  tags:${tags}  ${short(e.fields.title?.[LOCALE] ?? '')}${extra ? `  ${extra}` : ''}`);
  }
}

async function apply(file, dryRun) {
  if (!file) fail('usage: apply <patch.json> [--dry-run]');
  const patches = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(patches)) fail('patch file must be an array');
  const { env, link } = await connect();
  for (const { entry, set = {}, unset = [], addTags = [], removeTags = [] } of patches) {
    const e = await env.getEntry(entry);
    out(`${entry}  ${e.sys.contentType.sys.id}  ${state(e)}`);
    for (const [field, value] of Object.entries(set)) {
      out(`  ${field}: ${short(e.fields[field]?.[LOCALE])}\n    -> ${short(value)}`);
      e.fields[field] = { ...(e.fields[field] || {}), [LOCALE]: value };
    }
    for (const field of unset) {
      out(`  ${field}: ${short(e.fields[field]?.[LOCALE])}\n    -> (removed)`);
      delete e.fields[field];
    }
    if (addTags.length || removeTags.length) {
      const current = (e.metadata?.tags ?? []).filter((t) => !removeTags.includes(t.sys.id));
      const ids = new Set(current.map((t) => t.sys.id));
      const added = addTags.filter((t) => !ids.has(t));
      const before = (e.metadata?.tags ?? []).map((t) => t.sys.id).join(',') || '(none)';
      out(`  tags: ${before}\n    -> ${[...ids, ...added].join(',') || '(none)'}`);
      e.metadata = { ...(e.metadata || {}), tags: [...current, ...added.map((id) => ({ sys: { type: 'Link', linkType: 'Tag', id } }))] };
    }
    if (!dryRun) {
      const saved = await e.update();
      out(`  saved as ${state(saved)}: ${link(entry)}`);
    }
  }
  out(dryRun ? '\nDry run: nothing was written.' : '\nSaved. Nothing was published; review and publish in Contentful.');
}

async function publish(ids) {
  if (!ids.length) fail('usage: publish <entryId> [...]');
  const { env, link } = await connect();
  for (const id of ids) {
    const e = await env.getEntry(id);
    if (state(e) === 'published') {
      out(`${id}  already published`);
      continue;
    }
    const p = await e.publish();
    out(`${id}  ${p.sys.contentType.sys.id}  published: ${link(id)}`);
  }
}

async function unpublishOrArchive(ids, archive, dryRun) {
  if (!ids.length) fail(`usage: ${archive ? 'archive' : 'unpublish'} <entryId> [...] [--dry-run]`);
  const { env, link } = await connect();
  for (const id of ids) {
    let e = await env.getEntry(id);
    const title = e.fields.title?.[LOCALE] ?? e.fields.slug?.[LOCALE] ?? '';
    const steps = [];
    if (e.sys.publishedVersion) steps.push('unpublish');
    if (archive && !e.sys.archivedVersion) steps.push('archive');
    out(`${id}  ${e.sys.contentType.sys.id}  ${state(e)}  "${title}"  -> ${steps.join(' + ') || 'nothing to do'}`);
    if (dryRun) continue;
    if (steps.includes('unpublish')) e = await e.unpublish();
    if (steps.includes('archive')) e = await e.archive();
    if (steps.length) out(`  done: ${link(id)}`);
  }
  if (dryRun) out('\nDry run: nothing was written.');
}

async function addField(typeId, file, dryRun) {
  if (!typeId || !file) fail('usage: add-field <contentTypeId> <field.json> [--dry-run]');
  const { helpText, ...field } = JSON.parse(readFileSync(file, 'utf8'));
  if (!field.id || !field.name || !field.type) fail('field.json needs id, name and type');
  const { env } = await connect();
  const type = await env.getContentType(typeId);
  if (type.fields.some((f) => f.id === field.id)) fail(`${typeId} already has a field "${field.id}"; nothing changed`);
  out(`${typeId}: add field ${field.id} (${field.type})  ${JSON.stringify(field.validations ?? [])}${helpText ? `\n  help text: ${helpText}` : ''}`);
  if (dryRun) return out('\nDry run: nothing was written.');
  type.fields.push({ localized: false, required: false, disabled: false, omitted: false, ...field });
  const saved = await type.update();
  await saved.publish();
  out(`  added and content type activated`);
  if (helpText) {
    const ui = await env.getEditorInterfaceForContentType(typeId);
    const widgetId = field.validations?.some((v) => v.in) ? 'dropdown' : undefined;
    ui.controls = [...(ui.controls ?? []).filter((c) => c.fieldId !== field.id), { fieldId: field.id, ...(widgetId && { widgetId, widgetNamespace: 'builtin' }), settings: { helpText } }];
    await ui.update();
    out(`  editor help text set`);
  }
}

// Print only the API error details, never the request (its headers carry the token).
process.on('unhandledRejection', (err) => {
  let detail = err?.message ?? String(err);
  try {
    const parsed = JSON.parse(detail);
    detail = `${parsed.status} ${parsed.message}: ${JSON.stringify(parsed.details ?? {})}`;
  } catch {
    // not a JSON API error
  }
  fail(`Error: ${detail}`);
});

if (cmd === 'list') await list(args[0]);
else if (cmd === 'show') await show(args.filter((a) => a !== '--full'));
else if (cmd === 'apply') await apply(args[0], args.includes('--dry-run'));
else if (cmd === 'publish') await publish(args);
else if (cmd === 'add-field') await addField(args[0], args[1], args.includes('--dry-run'));
else if (cmd === 'unpublish' || cmd === 'archive') await unpublishOrArchive(args.filter((a) => !a.startsWith('--')), cmd === 'archive', args.includes('--dry-run'));
else fail('usage: list <contentTypeId> | show <entryId> [...] | apply <patch.json> [--dry-run] | publish <entryId> [...] | unpublish|archive <entryId> [...] [--dry-run] | add-field <contentTypeId> <field.json> [--dry-run]');
