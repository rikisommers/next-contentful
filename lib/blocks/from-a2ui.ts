/**
 * A2UI surfaces (lib/a2ui) to plain blocks: the only code that knows the catalog's component
 * shapes. The output renders with PostBody like any page.
 *
 * Answers stay grounded: case study cards come from the site's own list by slug (unknown slugs
 * are dropped), images must be Contentful assets, and embeds and links must be https.
 * @module lib/blocks/from-a2ui
 */
import type { ArticleSummary, BlockData, ListBlock, Media } from './types';
import { markdownToRichText } from './markdown';
import { readPath, type ComponentInstance, type Issue, type Surface } from '../a2ui/surface';

export interface FromA2uiOptions {
  /** This site's catalog id; components from other catalogs are skipped. */
  catalogId: string;
  /** Listed case studies by slug: the only ones cards may link to. */
  articles: Record<string, ArticleSummary>;
}

const MAX_CASE_STUDIES = 6;
const IMAGE_HOSTS = /^https:\/\/(images|videos|assets)\.ctfassets\.net\//;

/** A DynamicString: a literal, or `{"@path": "/..."}` read from the data model. Function calls aren't supported. */
function str(value: unknown, surface: Surface): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (value && typeof value === 'object' && typeof (value as { '@path'?: unknown })['@path'] === 'string') {
    const read = readPath(surface.dataModel, (value as { '@path': string })['@path']);
    return typeof read === 'string' ? read.trim() || undefined : read == null ? undefined : String(read);
  }
  return undefined;
}

function strList(value: unknown, surface: Surface): string[] {
  const list =
    value && typeof value === 'object' && !Array.isArray(value) && '@path' in value
      ? readPath(surface.dataModel, String((value as { '@path': unknown })['@path']))
      : value;
  return Array.isArray(list) ? list.filter((s): s is string => typeof s === 'string') : [];
}

function media(value: unknown, issues: Issue[], where: string): Media | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const { url, alt } = value as { url?: unknown; alt?: unknown };
  if (typeof url !== 'string' || !IMAGE_HOSTS.test(url)) {
    issues.push(`${where}: image left out (not a Contentful asset URL).`);
    return undefined;
  }
  return { url, description: typeof alt === 'string' ? alt : '' };
}

const LIST_VARIANTS = new Set(['results', 'timeline', 'feature', 'content']);

/** One component to a block, or null when it can't be shown. */
export function componentToBlock(c: ComponentInstance, surface: Surface, options: FromA2uiOptions, issues: Issue[]): BlockData | null {
  const s = (key: string) => str(c[key], surface);
  const where = `${c.component} "${c.id}"`;

  switch (c.component) {
    case 'Hero': {
      const title = s('title');
      if (!title) break;
      return { type: 'hero', title, tag: s('eyebrow'), content: s('content'), image: media(c.image, issues, where) };
    }
    case 'Intro':
      return { type: 'intro', client: s('client'), role: s('role'), duration: s('duration'), overview: s('overview') };
    case 'SectionHeader': {
      const content = s('statement');
      if (!content) break;
      return { type: 'header', title: s('eyebrow'), content };
    }
    case 'Article': {
      const markdown = s('markdown');
      if (!markdown) break;
      return { type: 'article', title: s('title'), body: markdownToRichText(markdown) };
    }
    case 'CaseStudies': {
      const slugs = strList(c.slugs, surface);
      const articles = slugs.map((slug) => options.articles[slug]).filter((a): a is ArticleSummary => !!a).slice(0, MAX_CASE_STUDIES);
      const unknown = slugs.filter((slug) => !options.articles[slug]);
      if (unknown.length) issues.push(`${where}: unknown case studies left out: ${unknown.join(', ')}.`);
      if (!articles.length) break;
      return { type: 'articles', display: c.display === 'list' ? 'list' : 'grid', articles };
    }
    case 'Image': {
      if (!c.image) break;
      const image = media(c.image, issues, where);
      if (!image) return null; // Already reported.
      return { type: 'image', image, title: s('caption'), size: c.size === 'full' ? 'full' : 'column' };
    }
    case 'Quote': {
      const content = s('text');
      if (!content) break;
      return { type: 'quote', content, author: s('author'), title: s('role') };
    }
    case 'List': {
      const items = (Array.isArray(c.items) ? c.items : [])
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && typeof item.title === 'string')
        .slice(0, 12)
        .map((item) => ({
          title: item.title as string,
          content: typeof item.content === 'string' ? item.content : undefined,
          number: typeof item.label === 'string' ? item.label : undefined,
        }));
      if (!items.length) break;
      const variant = typeof c.variant === 'string' && LIST_VARIANTS.has(c.variant) ? c.variant : 'content';
      return { type: 'list', title: s('title'), content: s('intro'), listType: variant, items } satisfies ListBlock;
    }
    case 'Code': {
      const code = s('code');
      if (!code) break;
      return { type: 'code', code, title: s('title'), language: typeof c.language === 'string' ? c.language : undefined };
    }
    case 'Embed': {
      const url = s('url');
      if (!url || !/^https:\/\//.test(url)) {
        issues.push(`${where}: left out (needs an https URL).`);
        return null;
      }
      return { type: 'embed', url, title: s('title'), caption: s('caption') };
    }
    default:
      issues.push(`${where}: not in this catalog.`);
      return null;
  }
  issues.push(`${where}: left out (missing required content).`);
  return null;
}

/** A surface to blocks, in the order of the root Page's children. */
export function blocksFromA2ui(surface: Surface, options: FromA2uiOptions, issues: Issue[] = []): BlockData[] {
  const root = surface.components.root;
  if (!root) return []; // Still streaming, or nothing yet.
  if (root.component !== 'Page') {
    issues.push(`The root is a ${root.component}; it must be a Page.`);
    return [];
  }
  const children = root.children;
  if (!Array.isArray(children)) {
    issues.push('Page children must be a list of ids (templates are not supported).');
    return [];
  }
  const blocks: BlockData[] = [];
  for (const id of children) {
    const c = typeof id === 'string' ? surface.components[id] : undefined;
    if (!c) continue; // Not streamed yet.
    const catalog = c['@catalogId'] ?? surface.catalogId;
    if (catalog !== options.catalogId) {
      issues.push(`${c.component} "${c.id}": from another catalog (${catalog ?? 'none'}), skipped.`);
      continue;
    }
    const block = componentToBlock(c, surface, options, issues);
    if (block) blocks.push(block);
  }
  return blocks;
}
