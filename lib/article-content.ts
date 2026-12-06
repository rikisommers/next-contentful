/**
 * A case study's blocks as plain content, for feeds and AI readers (RSS `content:encoded`,
 * `/articles/<slug>.md`, `/llms-full.txt`).
 *
 * Blocks become a small neutral document (headings, paragraphs, lists, media, code), which is
 * then written out as Markdown or HTML. Only text and media are kept: theme, layout and
 * animation settings are dropped.
 */
import { toPlainText } from '../components/utils/plain-text';

export interface Inline {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
}

export type DocNode =
  | { type: 'heading'; level: 2 | 3 | 4; text: string }
  | { type: 'paragraph'; inlines: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'quote'; inlines: Inline[]; cite?: string }
  | { type: 'facts'; rows: [string, string][] }
  | { type: 'image'; url: string; alt: string; caption?: string }
  | { type: 'video'; url: string; caption?: string }
  | { type: 'link'; url: string; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'rule' };

// ---------- Contentful → document ----------

interface RichNode {
  nodeType: string;
  value?: string;
  marks?: { type: string }[];
  data?: { uri?: string };
  content?: RichNode[];
}

type Block = Record<string, unknown> & { __typename?: string };
interface Asset {
  url?: string | null;
  title?: string | null;
  description?: string | null;
  contentType?: string | null;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const plain = (v: unknown) => toPlainText(str(v).replace(/^\s*#+\s*/gm, ''));
const items = <T>(collection: unknown): T[] =>
  ((collection as { items?: (T | null)[] } | null)?.items ?? []).filter((x): x is T => !!x);
const absolute = (url: string) => (url.startsWith('//') ? `https:${url}` : url);

function inlinesOf(node: RichNode): Inline[] {
  if (node.nodeType === 'text') {
    const marks = new Set((node.marks ?? []).map((m) => m.type));
    return node.value
      ? [{ text: node.value, ...(marks.has('bold') && { bold: true }), ...(marks.has('italic') && { italic: true }), ...(marks.has('code') && { code: true }) }]
      : [];
  }
  const children = (node.content ?? []).flatMap(inlinesOf);
  if ((node.nodeType === 'hyperlink' || node.nodeType === 'entry-hyperlink') && node.data?.uri) {
    return children.map((c) => ({ ...c, href: node.data!.uri }));
  }
  return children;
}

const hasText = (inlines: Inline[]) => inlines.some((i) => i.text.trim());

function richToNodes(node: RichNode): DocNode[] {
  switch (node.nodeType) {
    case 'document':
      return (node.content ?? []).flatMap(richToNodes);
    case 'paragraph': {
      const inlines = inlinesOf(node);
      return hasText(inlines) ? [{ type: 'paragraph', inlines }] : [];
    }
    case 'heading-1':
    case 'heading-2':
    case 'heading-3':
    case 'heading-4':
    case 'heading-5':
    case 'heading-6': {
      const n = Number(node.nodeType.slice(-1));
      const text = inlinesOf(node).map((i) => i.text).join('').trim();
      return text ? [{ type: 'heading', level: n <= 2 ? 3 : 4, text }] : [];
    }
    case 'unordered-list':
    case 'ordered-list':
      return [
        {
          type: 'list',
          ordered: node.nodeType === 'ordered-list',
          items: (node.content ?? []).map((li) => inlinesOf(li)).filter(hasText),
        },
      ];
    case 'blockquote':
      return [{ type: 'quote', inlines: inlinesOf(node) }];
    case 'hr':
      return [{ type: 'rule' }];
    case 'table':
      // Rows as list items: keeps the text without trying to render a table in every format.
      return [
        {
          type: 'list',
          ordered: false,
          items: (node.content ?? []).map((row) =>
            (row.content ?? []).flatMap((cell, i) => [...(i ? [{ text: ' | ' }] : []), ...inlinesOf(cell)])
          ),
        },
      ];
    default:
      return [];
  }
}

function mediaNode(asset: Asset | null | undefined, caption?: string): DocNode[] {
  if (!asset?.url) return [];
  const url = absolute(asset.url);
  if (asset.contentType?.startsWith('video/')) return [{ type: 'video', url, caption: caption || str(asset.title) || undefined }];
  return [{ type: 'image', url, alt: str(asset.description) || str(asset.title), caption: caption || undefined }];
}

function blockToNodes(block: Block): DocNode[] {
  switch (block.__typename) {
    case 'BlockHero': {
      const out: DocNode[] = [];
      const intro = plain(block.intro);
      const content = plain(block.content);
      if (intro) out.push({ type: 'paragraph', inlines: [{ text: intro, bold: true }] });
      if (content) out.push({ type: 'paragraph', inlines: [{ text: content }] });
      return out;
    }
    case 'BlockIntro': {
      const rows = (['client', 'role', 'duration'] as const)
        .map((k) => [k[0].toUpperCase() + k.slice(1), plain(block[k])] as [string, string])
        .filter(([, v]) => v);
      const overview = plain(block.overview);
      return [...(rows.length ? [{ type: 'facts', rows } as DocNode] : []), ...(overview ? [{ type: 'paragraph', inlines: [{ text: overview }] } as DocNode] : [])];
    }
    case 'BlockHeader': {
      const text = plain(block.content) || plain(block.title);
      return text ? [{ type: 'heading', level: 2, text }] : [];
    }
    case 'BlockArticle': {
      const json = (block.contentRich as { json?: RichNode } | null)?.json;
      const label = plain(block.title);
      const body = json ? richToNodes(json) : [];
      // The label sits above the text on the page; keep it only when it adds a sub-heading.
      const heading: DocNode[] = label && body.length && body[0].type !== 'heading' ? [{ type: 'heading', level: 3, text: label }] : [];
      return [...heading, ...body, ...items<Asset>(block.imgCollection).flatMap((a) => mediaNode(a))];
    }
    case 'BlockImage': {
      const caption = plain(block.title);
      const video = str(block.video);
      if (video) return [{ type: 'video', url: video, caption: caption || undefined }];
      return mediaNode(block.image as Asset, caption);
    }
    case 'BlockImages':
      return items<Asset>(block.imagesCollection).flatMap((a) => mediaNode(a, str(a.title)));
    case 'BlockList': {
      const title = plain(block.title);
      const intro = plain(block.content);
      const listItems = items<{ title?: string; number?: string; content?: string }>(block.itemsCollection).map((it) => {
        const head = [str(it.number), plain(it.title)].filter(Boolean).join('. ');
        const body = plain(it.content);
        return [...(head ? [{ text: head, bold: true }] : []), ...(head && body ? [{ text: ': ' }] : []), ...(body ? [{ text: body }] : [])];
      });
      return [
        ...(title ? [{ type: 'heading', level: 3, text: title } as DocNode] : []),
        ...(intro ? [{ type: 'paragraph', inlines: [{ text: intro }] } as DocNode] : []),
        ...(listItems.length ? [{ type: 'list', ordered: false, items: listItems.filter(hasText) } as DocNode] : []),
      ];
    }
    case 'BlockQuote': {
      const text = plain(block.content);
      const cite = [str(block.author), plain(block.title)].filter(Boolean).join(', ');
      return text ? [{ type: 'quote', inlines: [{ text }], cite: cite || undefined }] : [];
    }
    case 'BlockCode': {
      const code = typeof block.code === 'string' ? block.code.replace(/\s+$/, '') : '';
      const title = plain(block.title);
      return code
        ? [...(title ? [{ type: 'paragraph', inlines: [{ text: title, italic: true }] } as DocNode] : []), { type: 'code', language: str(block.type) || 'text', code }]
        : [];
    }
    case 'BlockEmbed': {
      const url = str(block.url);
      return url ? [{ type: 'link', url, text: plain(block.caption) || plain(block.title) || url }] : [];
    }
    default:
      return [];
  }
}

/** A case study entry (with `csblocksCollection`) as a neutral document. */
export function articleDoc(entry: { csblocksCollection?: unknown } | null | undefined): DocNode[] {
  return items<Block>(entry?.csblocksCollection).flatMap(blockToNodes);
}

// ---------- document → Markdown ----------

const mdEscape = (text: string) => text.replace(/([\\`*_[\]])/g, '\\$1');

function inlineMd(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      let t = i.code ? `\`${i.text.replace(/`/g, '')}\`` : mdEscape(i.text);
      if (!i.code && i.text.trim()) {
        if (i.bold) t = `**${t}**`;
        if (i.italic) t = `*${t}*`;
      }
      return i.href ? `[${t}](${i.href})` : t;
    })
    .join('');
}

export function toMarkdown(doc: DocNode[]): string {
  return doc
    .map((n) => {
      switch (n.type) {
        case 'heading':
          return `${'#'.repeat(n.level)} ${n.text}`;
        case 'paragraph':
          return inlineMd(n.inlines);
        case 'list':
          return n.items.map((it, i) => `${n.ordered ? `${i + 1}.` : '-'} ${inlineMd(it)}`).join('\n');
        case 'quote':
          return `> ${inlineMd(n.inlines)}${n.cite ? `\n>\n> — ${n.cite}` : ''}`;
        case 'facts':
          return n.rows.map(([k, v]) => `- **${k}:** ${v}`).join('\n');
        case 'image':
          return `![${n.alt.replace(/[[\]]/g, '')}](${n.url})${n.caption ? `\n\n*${mdEscape(n.caption)}*` : ''}`;
        case 'video':
          return `[Video${n.caption ? `: ${mdEscape(n.caption)}` : ''}](${n.url})`;
        case 'link':
          return `[${mdEscape(n.text)}](${n.url})`;
        case 'code':
          return `\`\`\`${n.language}\n${n.code}\n\`\`\``;
        case 'rule':
          return '---';
      }
    })
    .join('\n\n');
}

// ---------- document → HTML ----------

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inlineHtml(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      let t = esc(i.text);
      if (i.code) t = `<code>${t}</code>`;
      if (i.bold) t = `<strong>${t}</strong>`;
      if (i.italic) t = `<em>${t}</em>`;
      return i.href ? `<a href="${esc(i.href)}">${t}</a>` : t;
    })
    .join('');
}

export function toHtml(doc: DocNode[]): string {
  return doc
    .map((n) => {
      switch (n.type) {
        case 'heading':
          return `<h${n.level}>${esc(n.text)}</h${n.level}>`;
        case 'paragraph':
          return `<p>${inlineHtml(n.inlines)}</p>`;
        case 'list': {
          const tag = n.ordered ? 'ol' : 'ul';
          return `<${tag}>${n.items.map((it) => `<li>${inlineHtml(it)}</li>`).join('')}</${tag}>`;
        }
        case 'quote':
          return `<blockquote><p>${inlineHtml(n.inlines)}</p>${n.cite ? `<cite>${esc(n.cite)}</cite>` : ''}</blockquote>`;
        case 'facts':
          return `<dl>${n.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
        case 'image':
          return `<figure><img src="${esc(n.url)}" alt="${esc(n.alt)}"/>${n.caption ? `<figcaption>${esc(n.caption)}</figcaption>` : ''}</figure>`;
        case 'video':
          return `<p><a href="${esc(n.url)}">Video${n.caption ? `: ${esc(n.caption)}` : ''}</a></p>`;
        case 'link':
          return `<p><a href="${esc(n.url)}">${esc(n.text)}</a></p>`;
        case 'code':
          return `<pre><code class="language-${esc(n.language)}">${esc(n.code)}</code></pre>`;
        case 'rule':
          return '<hr/>';
      }
    })
    .join('');
}
