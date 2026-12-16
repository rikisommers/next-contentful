import { describe, expect, it } from 'vitest';
import { articleDoc, toHtml, toMarkdown } from '../../lib/article-content';
import { buildArticleMarkdown, buildLlmsFullTxt, buildRssFeed, buildSitemap, buildLlmsTxt } from '../../lib/seo-feeds';
import { buildProfile } from '../../lib/profile';

const text = (value: string, marks: string[] = []) => ({ nodeType: 'text', value, marks: marks.map((type) => ({ type })) });

const entry = {
  csblocksCollection: {
    items: [
      { __typename: 'BlockHero', intro: 'Design review using the __same rules__', content: 'A plugin.' },
      { __typename: 'BlockIntro', client: 'Acme', role: 'Design and build', duration: '', overview: 'Context and result.' },
      { __typename: 'BlockHeader', title: 'Problem', content: 'Rules lived in code' },
      {
        __typename: 'BlockArticle',
        title: 'Why',
        contentRich: {
          json: {
            nodeType: 'document',
            content: [
              { nodeType: 'paragraph', content: [text('Designers '), text('never', ['bold']), text(' saw them.')] },
              { nodeType: 'paragraph', content: [{ nodeType: 'hyperlink', data: { uri: 'https://example.com' }, content: [text('Docs')] }] },
              { nodeType: 'unordered-list', content: [{ nodeType: 'list-item', content: [{ nodeType: 'paragraph', content: [text('One')] }] }] },
            ],
          },
        },
        imgCollection: { items: [] },
      },
      { __typename: 'BlockImage', title: 'Look at the summary', image: { url: '//images.ctfassets.net/a.png', description: 'The panel', contentType: 'image/png' } },
      { __typename: 'BlockImage', title: 'Loop', image: { url: '//videos.ctfassets.net/b.mp4', contentType: 'video/mp4' } },
      { __typename: 'BlockList', title: 'Results', listType: 'results', itemsCollection: { items: [{ title: '72 rules', content: 'One source.' }] } },
      { __typename: 'BlockCode', title: 'Build', type: 'javascript', code: 'const a = 1 < 2;\n' },
      { __typename: 'BlockEmbed', url: 'https://figma.com/x', caption: 'Prototype', title: 'Proto' },
      { __typename: 'BlockImage', title: 'Placeholder with no media' },
    ],
  },
};

describe('article content', () => {
  const doc = articleDoc(entry);

  it('turns blocks into Markdown with headings, facts, lists, media and code', () => {
    const md = toMarkdown(doc);
    expect(md).toContain('**Design review using the same rules**');
    expect(md).toContain('- **Client:** Acme\n- **Role:** Design and build');
    expect(md).not.toContain('Duration');
    expect(md).toContain('## Rules lived in code');
    expect(md).toContain('### Why\n\nDesigners **never** saw them.');
    expect(md).toContain('[Docs](https://example.com)');
    expect(md).toContain('![The panel](https://images.ctfassets.net/a.png)\n\n*Look at the summary*');
    expect(md).toContain('[Video: Loop](https://videos.ctfassets.net/b.mp4)');
    expect(md).toContain('### Results\n\n- **72 rules**: One source.');
    expect(md).toContain('```javascript\nconst a = 1 < 2;\n```');
    expect(md).toContain('[Prototype](https://figma.com/x)');
    expect(md).not.toContain('Placeholder');
  });

  it('writes the same document as escaped HTML', () => {
    const html = toHtml(doc);
    expect(html).toContain('<h2>Rules lived in code</h2>');
    expect(html).toContain('<p>Designers <strong>never</strong> saw them.</p>');
    expect(html).toContain('<figure><img src="https://images.ctfassets.net/a.png" alt="The panel"/><figcaption>Look at the summary</figcaption></figure>');
    expect(html).toContain('<pre><code class="language-javascript">const a = 1 &lt; 2;</code></pre>');
    expect(html).toContain('<dl><dt>Client</dt><dd>Acme</dd>');
  });

  it('returns nothing for an entry without blocks', () => {
    expect(articleDoc(null)).toEqual([]);
    expect(articleDoc({ csblocksCollection: { items: [null] } })).toEqual([]);
  });
});

describe('full-text feeds', () => {
  const profile = buildProfile({ sitetitle: 'Riki Sommers', jobTitle: 'Engineer' }, null);
  const doc = articleDoc(entry);
  const articles = [
    { slug: 'review', title: 'Plugin Review', subtitle: 'A plugin.', client: 'Acme', skills: ['Figma'], publishedAt: null, firstPublishedAt: '2026-12-06T00:00:00Z', siteTags: [], blockCount: 9 },
    { slug: 'secret', title: 'Secret', subtitle: null, publishedAt: null, firstPublishedAt: null, siteTags: [], blockCount: 4, protected: true },
  ];
  const docs = { review: doc, secret: doc };

  it('puts the full article in RSS content:encoded, and never protected ones', () => {
    const rss = buildRssFeed(articles, profile, undefined, docs);
    expect(rss).toContain('xmlns:content="http://purl.org/rss/1.0/modules/content/"');
    expect(rss).toContain('<content:encoded><![CDATA[<p><strong>Design review');
    expect(rss).not.toContain('Secret');
  });

  it('leaves protected case studies out of the sitemap and llms.txt', () => {
    expect(buildSitemap([], articles)).not.toContain('/articles/secret');
    expect(buildSitemap([], articles)).toContain('/llms-full.txt');
    const txt = buildLlmsTxt(profile, [], articles);
    expect(txt).not.toContain('Secret');
    expect(txt).toContain('([Markdown](http://localhost:3000/articles/review.md))');
    expect(txt).toContain('/llms-full.txt');
  });

  it('builds one article as Markdown with its source and the body', () => {
    const md = buildArticleMarkdown(articles[0], doc);
    expect(md.startsWith('# Plugin Review\n\n> A plugin\n\nSource: http://localhost:3000/articles/review\nClient: Acme\nSkills: Figma\nPublished: 2026-12-06')).toBe(true);
    expect(md).toContain('## Rules lived in code');
  });

  it('appends every listed article to llms-full.txt', () => {
    const full = buildLlmsFullTxt(profile, [], articles, docs);
    expect(full.startsWith('# Riki Sommers')).toBe(true);
    expect(full).toContain('\n## Plugin Review\n');
    expect(full).toContain('\n### Rules lived in code\n');
    expect(full).toContain('```javascript\nconst a = 1 < 2;\n```');
    expect(full).not.toContain('Secret');
  });
});
