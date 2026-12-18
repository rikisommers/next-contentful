/**
 * A small Markdown renderer for chat answers: Markdown in, Lit templates out. It never sets HTML
 * from a string, so the text can't add elements, scripts or handlers; links keep only `http(s)`,
 * `mailto` and same-site addresses. Text that is still streaming in (an unclosed `**` or code
 * fence) renders as it stands.
 *
 * Blocks: paragraphs, `#` headings, `-`/`*`/`+` and `1.` lists (nested by indenting), fenced and
 * indented code, `>` quotes, `---` rules and pipe tables. Inline: `code`, **bold**, *italics*,
 * ~~struck~~, [links](https://…) and bare https links; a line ending in two spaces or `\` breaks.
 * @module elements/components/markdown
 */
import { html, nothing, type TemplateResult } from 'lit';

type Inline = TemplateResult | string;

/** A link target that is safe to follow: http(s), mailto, or a path on this site. */
export function safeHref(url: string): string | undefined {
  const href = url.trim();
  if (/^(https?:|mailto:)/i.test(href)) return href;
  if (/^(\/(?!\/)|#|\.\.?\/)/.test(href)) return href;
  return undefined;
}

const INLINE = /(`+)([\s\S]*?[^`])\1(?!`)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|(?<![\w*])\*(?!\s)([\s\S]+?)(?<!\s)\*(?!\*)|(?<!\w)_(?!\s)([\s\S]+?)(?<!\s)_(?!\w)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|( {2,}|\\)\n/;

/** Inline Markdown as templates. */
export function renderInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      out.push(rest);
      break;
    }
    if (m.index) out.push(rest.slice(0, m.index));
    rest = rest.slice(m.index + m[0].length);
    if (m[2] !== undefined) out.push(html`<code>${m[2].replace(/^ (.*) $/, '$1')}</code>`);
    else if (m[3] !== undefined || m[4] !== undefined) out.push(html`<strong>${renderInline(m[3] ?? m[4])}</strong>`);
    else if (m[5] !== undefined) out.push(html`<s>${renderInline(m[5])}</s>`);
    else if (m[6] !== undefined || m[7] !== undefined) out.push(html`<em>${renderInline(m[6] ?? m[7])}</em>`);
    else if (m[8] !== undefined) {
      const href = safeHref(m[9]);
      out.push(href ? html`<a href=${href} rel="noopener noreferrer" target=${href.startsWith('http') ? '_blank' : nothing}>${renderInline(m[8])}</a>` : m[8]);
    } else if (m[10] !== undefined) out.push(html`<a href=${m[10]} rel="noopener noreferrer" target="_blank">${m[10]}</a>`);
    else out.push(html`<br />`);
  }
  return out;
}

interface ListItem { lines: string[] }

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+-]*)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^( {0,3})([-*+]|\d{1,9}[.)])\s+(.*)$/;
const QUOTE = /^ {0,3}> ?(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const cells = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

/** Block Markdown as one template. */
export function renderMarkdown(source: string): TemplateResult {
  return html`${renderBlocks(source.replace(/\r\n?/g, '\n').split('\n'))}`;
}

function renderBlocks(lines: string[]): TemplateResult[] {
  const out: TemplateResult[] = [];
  let i = 0;
  const blank = (l: string | undefined) => l === undefined || !l.trim();
  while (i < lines.length) {
    const line = lines[i];
    if (blank(line)) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++]);
      i++;
      out.push(html`<pre><code data-language=${fence[2] || nothing}>${body.join('\n')}</code></pre>`);
      continue;
    }
    if (/^ {4}/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && (/^ {4}/.test(lines[i]) || (blank(lines[i]) && /^ {4}/.test(lines[i + 1] ?? '')))) body.push(lines[i++].slice(4));
      out.push(html`<pre><code>${body.join('\n')}</code></pre>`);
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const content = renderInline(heading[2]);
      const level = heading[1].length;
      out.push(level === 1 ? html`<h1>${content}</h1>` : level === 2 ? html`<h2>${content}</h2>` : level === 3 ? html`<h3>${content}</h3>`
        : level === 4 ? html`<h4>${content}</h4>` : level === 5 ? html`<h5>${content}</h5>` : html`<h6>${content}</h6>`);
      i++;
      continue;
    }
    if (RULE.test(line)) {
      out.push(html`<hr />`);
      i++;
      continue;
    }
    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && !blank(lines[i])) {
        body.push(QUOTE.exec(lines[i])?.[1] ?? lines[i]);
        i++;
      }
      out.push(html`<blockquote>${renderBlocks(body)}</blockquote>`);
      continue;
    }
    const bullet = BULLET.exec(line);
    if (bullet) {
      const ordered = /\d/.test(bullet[2]);
      const indent = bullet[1].length;
      const items: ListItem[] = [];
      while (i < lines.length) {
        const l = lines[i];
        const b = BULLET.exec(l);
        if (b && b[1].length <= indent + 1 && /\d/.test(b[2]) === ordered) {
          items.push({ lines: [b[3]] });
          i++;
        } else if (!blank(l) && items.length && (/^\s/.test(l) || !(HEADING.test(l) || FENCE.test(l) || QUOTE.test(l) || RULE.test(l) || b))) {
          items[items.length - 1].lines.push(l.replace(/^ {1,4}/, ''));
          i++;
        } else if (blank(l) && /^\s+\S/.test(lines[i + 1] ?? '') && items.length) {
          items[items.length - 1].lines.push('');
          i++;
        } else break;
      }
      const lis = items.map((item) => {
        const [first, ...more] = item.lines;
        const nested = more.findIndex((l) => BULLET.test(l) || FENCE.test(l) || !l.trim());
        const text = nested < 0 ? [first, ...more] : [first, ...more.slice(0, nested)];
        const blocks = nested < 0 ? [] : more.slice(nested);
        return html`<li>${renderInline(text.join('\n'))}${blocks.length ? renderBlocks(blocks) : nothing}</li>`;
      });
      const start = ordered ? parseInt(bullet[2], 10) : 1;
      out.push(ordered ? html`<ol start=${start === 1 ? nothing : start}>${lis}</ol>` : html`<ul>${lis}</ul>`);
      continue;
    }
    if (line.includes('|') && TABLE_RULE.test(lines[i + 1] ?? '') && (lines[i + 1] ?? '').includes('-')) {
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : ''));
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && !blank(lines[i]) && lines[i].includes('|')) rows.push(cells(lines[i++]));
      const style = (n: number) => (align[n] ? `text-align:${align[n]}` : nothing);
      out.push(html`<div class="table"><table>
        <thead><tr>${head.map((c, n) => html`<th scope="col" style=${style(n)}>${renderInline(c)}</th>`)}</tr></thead>
        <tbody>${rows.map((r) => html`<tr>${head.map((_, n) => html`<td style=${style(n)}>${renderInline(r[n] ?? '')}</td>`)}</tr>`)}</tbody>
      </table></div>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && !blank(lines[i]) && !(HEADING.test(lines[i]) || FENCE.test(lines[i]) || QUOTE.test(lines[i]) || RULE.test(lines[i]) || (para.length && BULLET.test(lines[i])))) para.push(lines[i++]);
    out.push(html`<p>${renderInline(para.join('\n'))}</p>`);
  }
  return out;
}
