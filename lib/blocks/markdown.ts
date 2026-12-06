/**
 * Markdown to rich text (the Contentful rich-text JSON that article blocks render).
 * A small subset: headings, paragraphs, lists, quotes, rules, **bold**, *italic*, `code`, [links](url).
 * Used for text from sources other than Contentful, such as an AI reply.
 * @module lib/blocks/markdown
 */
import type { RichDocument } from './types';

type Node = { nodeType: string; data: Record<string, unknown>; content?: Node[]; value?: string; marks?: { type: string }[] };

const textNode = (value: string, marks: string[] = []): Node => ({ nodeType: 'text', value, marks: marks.map((type) => ({ type })), data: {} });

/** Only web and site-relative links; anything else (javascript:, data:) stays plain text. */
const safeUri = (uri: string) => /^(https?:\/\/|\/(?!\/)|#)/i.test(uri);

/** Inline Markdown: **bold**, *italic* or _italic_, `code`, [label](url). */
export function inlineNodes(input: string): Node[] {
  const nodes: Node[] = [];
  const pattern = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*)\*|(?<![\w])_([^_]+)_(?![\w])/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input))) {
    if (match.index > last) nodes.push(textNode(input.slice(last, match.index)));
    const [, bold, code, label, uri, italic, italicUnderscore] = match;
    if (bold !== undefined) nodes.push(textNode(bold, ['bold']));
    else if (code !== undefined) nodes.push(textNode(code, ['code']));
    else if (label !== undefined) {
      nodes.push(safeUri(uri) ? { nodeType: 'hyperlink', data: { uri }, content: [textNode(label)] } : textNode(label));
    } else nodes.push(textNode(italic ?? italicUnderscore ?? '', ['italic']));
    last = pattern.lastIndex;
  }
  if (last < input.length) nodes.push(textNode(input.slice(last)));
  return nodes.length ? nodes : [textNode('')];
}

const paragraph = (line: string): Node => ({ nodeType: 'paragraph', data: {}, content: inlineNodes(line) });
const BLOCK_START = /^(#{1,6}\s|>|\s*([-*+]|\d+[.)])\s|(-{3,}|\*{3,})\s*$)/;

/** Block Markdown. `#` becomes an h2: the page owns the h1. */
export function markdownToRichText(markdown: string | null | undefined): RichDocument {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  const content: Node[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = Math.min(Math.max(heading[1].length, 2), 6);
      content.push({ nodeType: `heading-${level}`, data: {}, content: inlineNodes(heading[2].trim()) });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      content.push({ nodeType: 'hr', data: {}, content: [] });
      i++;
      continue;
    }
    if (/^>/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, '').trim());
      content.push({ nodeType: 'blockquote', data: {}, content: [paragraph(quote.filter(Boolean).join(' '))] });
      continue;
    }
    const list = line.match(/^\s*([-*+]|\d+[.)])\s+/);
    if (list) {
      const ordered = /\d/.test(list[1]);
      const items: Node[] = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
        if (!m || /\d/.test(m[1]) !== ordered) break;
        items.push({ nodeType: 'list-item', data: {}, content: [paragraph(m[2].trim())] });
        i++;
      }
      content.push({ nodeType: ordered ? 'ordered-list' : 'unordered-list', data: {}, content: items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !BLOCK_START.test(lines[i]))) {
      para.push(lines[i++].trim());
    }
    content.push(paragraph(para.join(' ')));
  }
  return { nodeType: 'document', data: {}, content } as unknown as RichDocument;
}
