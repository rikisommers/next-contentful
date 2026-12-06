import { describe, expect, it } from 'vitest';
import { blockFromContentful, blocksFromContentful, mediaFromContentful } from '../../lib/blocks/from-contentful';

const asset = { url: '//images.ctfassets.net/a.png', title: 'A', description: 'Alt text', contentType: 'image/png', width: 800, height: 600 };

describe('blocksFromContentful', () => {
  it('maps each Contentful block to plain data, in order, skipping unknown and null entries', () => {
    const blocks = blocksFromContentful({
      items: [
        { __typename: 'BlockHero', intro: 'Headline', content: 'Sub', tag: 'Design', image: asset, infoMessage: null },
        null,
        { __typename: 'BlockSomethingNew', title: 'x' },
        { __typename: 'BlockHeader', title: 'Eyebrow', content: 'Statement', primaryPageHeader: false },
      ],
    });
    expect(blocks).toEqual([
      { type: 'hero', tag: 'Design', title: 'Headline', content: 'Sub', image: asset },
      { type: 'header', title: 'Eyebrow', content: 'Statement', primaryPageHeader: false },
    ]);
  });

  it('returns no blocks for a missing collection', () => {
    expect(blocksFromContentful(null)).toEqual([]);
    expect(blocksFromContentful({ items: null })).toEqual([]);
  });

  it('flattens collections and unwraps one-item enum arrays', () => {
    expect(
      blockFromContentful({
        __typename: 'BlockList',
        title: 'Results',
        content: null,
        type: ['results'],
        itemsCollection: { items: [{ title: '−42% bugs', content: 'In a quarter', number: null }, null] },
      })
    ).toEqual({ type: 'list', title: 'Results', listType: 'results', items: [{ title: '−42% bugs', content: 'In a quarter' }] });

    expect(blockFromContentful({ __typename: 'BlockCode', title: 'T', type: ['css'], code: 'a{}', embedurl: null })).toEqual({
      type: 'code',
      title: 'T',
      language: 'css',
      code: 'a{}',
    });
    expect(blockFromContentful({ __typename: 'BlockCode', type: 'javascript', code: '' })).toMatchObject({ language: 'javascript', code: '' });
  });

  it('turns rich text, legacy text and images into an article block', () => {
    const json = { nodeType: 'document', data: {}, content: [] };
    expect(
      blockFromContentful({
        __typename: 'BlockArticle',
        title: 'Why',
        contentRich: { json },
        content: { content: 'Old text' },
        imgCollection: { items: [asset, { url: null }] },
      })
    ).toEqual({ type: 'article', title: 'Why', body: json, text: 'Old text', media: [asset] });
  });

  it('separates article grids from lists', () => {
    const articles = { items: [{ __typename: 'CaseStudy', slug: 's', title: 'S', tags: ['a'], img: { url: '//x/y.png' } }] };
    expect(blockFromContentful({ __typename: 'BlockArticles', type: 'gridBento', filter: true, articlesCollection: articles })).toEqual({
      type: 'articles',
      display: 'grid',
      layout: 'gridBento',
      filter: true,
      articles: [{ slug: 's', title: 'S', tags: ['a'], img: { url: '//x/y.png' } }],
    });
    expect(blockFromContentful({ __typename: 'BlockArticlesList', articlesCollection: articles })).toMatchObject({ display: 'list', articles: [{ slug: 's' }] });
  });

  it('reads image size, gallery media, embeds, quotes and intros', () => {
    expect(blockFromContentful({ __typename: 'BlockImage', title: 'Cap', size: ['full'], image: asset, video: null })).toEqual({
      type: 'image',
      title: 'Cap',
      image: asset,
      size: 'full',
    });
    expect(blockFromContentful({ __typename: 'BlockImage', size: ['column'], image: asset })).not.toHaveProperty('size');
    expect(blockFromContentful({ __typename: 'BlockImages', maxCols: 3, imagesCollection: { items: [asset] } })).toEqual({ type: 'images', media: [asset], maxCols: 3 });
    expect(blockFromContentful({ __typename: 'BlockEmbed', title: 'Proto', url: 'https://figma.com/x', caption: 'Try it', displayFullWidth: true })).toEqual({
      type: 'embed',
      title: 'Proto',
      url: 'https://figma.com/x',
      caption: 'Try it',
      displayFullWidth: true,
    });
    expect(blockFromContentful({ __typename: 'BlockQuote', content: 'Q', author: 'Sam', authorImage: null, callToAction: null })).toEqual({ type: 'quote', content: 'Q', author: 'Sam' });
    expect(blockFromContentful({ __typename: 'BlockIntro', client: 'Acme', role: 'Lead', duration: '', overview: 'O' })).toEqual({ type: 'intro', client: 'Acme', role: 'Lead', overview: 'O' });
    expect(blockFromContentful({ __typename: 'BlockHotspotImage', imageUrl: 'u', hotspots: { hotspots: [{ x: 1, y: 2, width: 3, height: 4 }] } })).toEqual({
      type: 'hotspotImage',
      imageUrl: 'u',
      hotspots: [{ x: 1, y: 2, width: 3, height: 4 }],
    });
  });

  it('leaves no undefined values, so getStaticProps can serialise the result', () => {
    const block = blockFromContentful({ __typename: 'BlockHero', intro: null, content: undefined, image: null });
    expect(block).toEqual({ type: 'hero' });
    expect(JSON.parse(JSON.stringify(block))).toEqual(block);
  });

  it('drops assets without a URL', () => {
    expect(mediaFromContentful({ url: null })).toBeUndefined();
    expect(mediaFromContentful({ url: '//a/b.mp4', contentType: 'video/mp4' })).toEqual({ url: '//a/b.mp4', contentType: 'video/mp4' });
  });
});
