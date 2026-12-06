import { describe, it, expect } from 'vitest';
import { buildCatalog, COMPONENTS } from '../../lib/a2ui/catalog';
import { applyMessages, readPath, writePath, type A2uiMessage, type Issue } from '../../lib/a2ui/surface';
import { blocksFromA2ui } from '../../lib/blocks/from-a2ui';
import { markdownToRichText } from '../../lib/blocks/markdown';
import { sampleMessages } from '../../lib/a2ui/sample';

const ID = 'https://example.test/a2ui/catalog.json';
const articles = {
  'design-systems': { slug: 'design-systems', title: 'Design Systems' },
  motion: { slug: 'motion', title: 'Motion' },
};
const IMG = 'https://images.ctfassets.net/space/asset/hero.png';

function render(messages: A2uiMessage[]) {
  const issues: Issue[] = [];
  const surface = applyMessages(messages, issues).s;
  return { blocks: surface ? blocksFromA2ui(surface, { catalogId: ID, articles }, issues) : [], issues };
}

const page = (children: string[], components: object[] = []): A2uiMessage => ({
  version: '1.0',
  createSurface: { surfaceId: 's', catalogId: ID, components: [{ id: 'root', component: 'Page', children }, ...(components as never[])] },
});

describe('catalog', () => {
  const catalog = buildCatalog(ID);
  const allowedRoot = ['$schema', '$id', 'protocolVersion', '$defs', 'title', 'description', 'catalogId', 'metadata', 'instructions', 'components', 'functions'];

  it('is an A2UI v1.0 catalog definition', () => {
    expect(catalog.catalogId).toBe(ID);
    expect(catalog.$id).toBe(ID);
    expect(catalog.protocolVersion).toBe('1.0');
    for (const key of Object.keys(catalog)) expect(allowedRoot).toContain(key);
    expect(Object.keys(catalog.$defs)).toEqual(expect.arrayContaining(['anyComponent', 'anyFunction']));
  });

  it('names each component and lists them all in anyComponent', () => {
    const names = Object.keys(COMPONENTS);
    for (const name of names) {
      const def = COMPONENTS[name] as { properties: { component: { const: string } }; required: string[] };
      expect(def.properties.component.const).toBe(name);
      expect(def.required).toContain('component');
      expect(def).not.toHaveProperty('oneOf');
      expect(def).not.toHaveProperty('anyOf');
    }
    expect(catalog.$defs.anyComponent.oneOf.map((r) => r.$ref)).toEqual(names.map((n) => `#/components/${n}`));
    expect(names).not.toContain('Surface');
  });

  it('refers to the shared A2UI types by absolute URL', () => {
    const refs = JSON.stringify(catalog).match(/"\$ref":"[^"]+"/g) ?? [];
    for (const ref of refs) expect(ref).toMatch(/"\$ref":"(#\/|https:\/\/a2ui\.org\/specification\/v1_0\/common_types\.json#)/);
  });
});

describe('surface messages', () => {
  it('reads and writes JSON Pointers without mutating', () => {
    const model = { a: { b: 1 } };
    const next = writePath(model, '/a/c', 2);
    expect(next).toEqual({ a: { b: 1, c: 2 } });
    expect(model).toEqual({ a: { b: 1 } });
    expect(writePath(next, '/a/b', null)).toEqual({ a: { c: 2 } });
    expect(readPath({ 'x/y': 5 }, '/x~1y')).toBe(5);
  });

  it('creates, updates and deletes surfaces, and reports a duplicate create', () => {
    const issues: Issue[] = [];
    const surfaces = applyMessages(
      [
        page(['a']),
        { updateComponents: { surfaceId: 's', components: [{ id: 'a', component: 'Article', markdown: 'Hi' }] } },
        { updateDataModel: { surfaceId: 's', path: '/name', value: 'N' } },
        page([]),
      ],
      issues
    );
    expect(Object.keys(surfaces.s.components)).toEqual(['root', 'a']);
    expect(surfaces.s.dataModel).toEqual({ name: 'N' });
    expect(issues).toEqual(['Surface "s" already exists (INTEGRITY_ERROR).']);
    expect(applyMessages([page([]), { deleteSurface: { surfaceId: 's' } }])).toEqual({});
  });
});

describe('blocksFromA2ui', () => {
  it('maps components to blocks in the order of the Page children', () => {
    const { blocks, issues } = render([
      page(['h', 'l', 'c'], [
        { id: 'c', component: 'Code', code: 'x', language: 'ts' },
        { id: 'h', component: 'Hero', title: 'Hi __there__', eyebrow: 'Q', image: { url: IMG, alt: 'A hero' } },
        { id: 'l', component: 'List', variant: 'results', items: [{ title: '40% faster', label: '1' }, { nope: true }] },
      ]),
    ]);
    expect(issues).toEqual([]);
    expect(blocks).toEqual([
      { type: 'hero', title: 'Hi __there__', tag: 'Q', content: undefined, image: { url: IMG, description: 'A hero' } },
      { type: 'list', title: undefined, content: undefined, listType: 'results', items: [{ title: '40% faster', content: undefined, number: '1' }] },
      { type: 'code', code: 'x', title: undefined, language: 'ts' },
    ]);
  });

  it('resolves data bindings, including later updates', () => {
    const { blocks } = render([
      page(['t'], [{ id: 't', component: 'SectionHeader', statement: { '@path': '/s' } }]),
      { updateDataModel: { surfaceId: 's', path: '/s', value: 'Bound' } },
    ]);
    expect(blocks).toEqual([{ type: 'header', title: undefined, content: 'Bound' }]);
  });

  it('keeps answers grounded in the site content', () => {
    const { blocks, issues } = render([
      page(['w', 'i', 'e', 'x', 'o'], [
        { id: 'w', component: 'CaseStudies', slugs: ['motion', 'made-up'] },
        { id: 'i', component: 'Image', image: { url: 'https://evil.example/x.png', alt: 'x' } },
        { id: 'e', component: 'Embed', url: 'javascript:alert(1)' },
        { id: 'x', component: 'Carousel' },
        { id: 'o', component: 'Hero', title: 'Other', '@catalogId': 'https://other.example/catalog.json' },
      ]),
    ]);
    expect(blocks).toEqual([{ type: 'articles', display: 'grid', articles: [articles.motion] }]);
    expect(issues).toHaveLength(5);
    expect(issues[0]).toContain('made-up');
  });

  it('renders what has arrived while an answer streams', () => {
    expect(render([page(['a', 'b'])]).blocks).toEqual([]);
    const partial = render([page(['a', 'b']), { updateComponents: { surfaceId: 's', components: [{ id: 'b', component: 'Quote', text: 'Q' }] } }]);
    expect(partial.blocks.map((b) => b.type)).toEqual(['quote']);
    expect(partial.issues).toEqual([]);
  });

  it('needs a Page root', () => {
    const issues: Issue[] = [];
    const s = applyMessages([{ createSurface: { surfaceId: 's', catalogId: ID, components: [{ id: 'root', component: 'Hero', title: 'x' }] } }]).s;
    expect(blocksFromA2ui(s, { catalogId: ID, articles }, issues)).toEqual([]);
    expect(issues[0]).toContain('must be a Page');
  });

  it('renders the development sample', () => {
    const list = Object.values(articles).map((a) => ({ ...a, img: { url: IMG, description: 'alt' } }));
    const issues: Issue[] = [];
    const s = applyMessages(sampleMessages(list, ID), issues)['sample-answer'];
    const blocks = blocksFromA2ui(s, { catalogId: ID, articles }, issues);
    expect(blocks.map((b) => b.type)).toEqual(['hero', 'intro', 'header', 'article', 'articles', 'image', 'list', 'quote', 'code']);
    expect(issues).toHaveLength(2); // the made-up slug and the Carousel
  });
});

describe('markdownToRichText', () => {
  it('converts the subset and drops unsafe links', () => {
    const doc = markdownToRichText('# Title\n\nSome **bold** and [ok](/tags) [bad](javascript:alert(1)).\n\n- one\n- two') as unknown as {
      content: { nodeType: string; content: { nodeType: string; data?: { uri?: string } }[] }[];
    };
    expect(doc.content.map((n) => n.nodeType)).toEqual(['heading-2', 'paragraph', 'unordered-list']);
    const links = doc.content[1].content.filter((n) => n.nodeType === 'hyperlink');
    expect(links.map((l) => l.data?.uri)).toEqual(['/tags']);
  });
});
