/**
 * The site's A2UI catalog: the blocks an AI agent may use to answer, as an A2UI v1.0
 * catalog (a JSON Schema document). Served at /a2ui/catalog.json. Each component maps to one
 * plain block (lib/blocks/types.ts) in `lib/blocks/from-a2ui.ts`, so answers render with the
 * same components as the pages.
 * Spec: https://a2ui.org/specification/v1.0-a2ui/
 * @module lib/a2ui/catalog
 */
import { absoluteUrl } from '../site';

export const A2UI_VERSION = '1.0';
export const CATALOG_PATH = '/a2ui/catalog.json';

/** Shared A2UI types, by absolute URL so the catalog resolves wherever it's hosted. */
const COMMON = 'https://a2ui.org/specification/v1_0/common_types.json#/$defs/';
const dynamicString = (description: string) => ({ $ref: `${COMMON}DynamicString`, description });
const image = (description: string) => ({ $ref: '#/$defs/Image', description });

/** This catalog's id: its own URL. */
export const catalogId = (): string => absoluteUrl(CATALOG_PATH);

type Schema = Record<string, unknown>;

/** A component: its `component` name, props, and which props are required. */
function component(name: string, description: string, properties: Schema, required: string[], allowedParents = ['Page']): Schema {
  return {
    type: 'object',
    description,
    allowedParents,
    properties: { component: { const: name }, ...properties },
    required: ['component', ...required],
  };
}

export const COMPONENTS: Record<string, Schema> = {
  Page: component(
    'Page',
    'The answer as a page. Always the root component (id "root"); its children are blocks, shown in order.',
    { children: { $ref: `${COMMON}ChildList`, description: 'Block ids, in reading order.' } },
    ['children'],
    ['Surface']
  ),
  Hero: component(
    'Hero',
    'A large opening headline. Use at most one, first.',
    {
      title: dynamicString('The headline. Wrap one word in double underscores to highlight it: "Design __systems__ at scale".'),
      eyebrow: dynamicString('A short label above the headline.'),
      content: dynamicString('One or two sentences under the headline.'),
      image: image('A background image from the provided content.'),
    },
    ['title']
  ),
  Intro: component(
    'Intro',
    'Facts about a project: client, role and duration, with an overview.',
    {
      client: dynamicString('Client or company.'),
      role: dynamicString('What the owner did.'),
      duration: dynamicString('How long, e.g. "6 months".'),
      overview: dynamicString('Problem, goal and result in two or three sentences.'),
    },
    []
  ),
  SectionHeader: component(
    'SectionHeader',
    'Opens a section. The statement says what was done or found, not a bare label.',
    {
      eyebrow: dynamicString('A short label, e.g. "Research".'),
      statement: dynamicString('The section statement, e.g. "Ran a tree test to see where customers look for discounts".'),
    },
    ['statement']
  ),
  Article: component(
    'Article',
    'A passage of text, 40 to 150 words, one idea.',
    {
      title: dynamicString('An optional small heading.'),
      markdown: dynamicString('The text in Markdown: paragraphs, lists, **bold**, *italic*, [links](/articles/slug).'),
    },
    ['markdown']
  ),
  CaseStudies: component(
    'CaseStudies',
    'Cards linking to case studies. Use only slugs from the provided content.',
    {
      slugs: {
        $ref: `${COMMON}DynamicStringList`,
        description: 'Case study slugs, most relevant first (at most 6).',
      },
      display: { type: 'string', enum: ['grid', 'list'], default: 'grid', description: 'Image tiles or a text list.' },
    },
    ['slugs']
  ),
  Image: component(
    'Image',
    'An image with a caption.',
    {
      image: image('The image, from the provided content.'),
      caption: dynamicString('What it shows and why it matters.'),
      size: { type: 'string', enum: ['column', 'full'], default: 'column', description: '"full" spans the page width.' },
    },
    ['image']
  ),
  Quote: component(
    'Quote',
    'A quotation. Only quote words that appear in the provided content.',
    {
      text: dynamicString('The quotation.'),
      author: dynamicString('Who said it.'),
      role: dynamicString("The speaker's role."),
    },
    ['text']
  ),
  List: component(
    'List',
    'A list of short items: results with numbers, timeline steps, features or plain content.',
    {
      title: dynamicString('An optional heading.'),
      intro: dynamicString('An optional sentence before the items.'),
      variant: { type: 'string', enum: ['results', 'timeline', 'feature', 'content'], default: 'content' },
      items: {
        type: 'array',
        maxItems: 12,
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'The item, e.g. a result such as "40% fewer support calls".' },
            content: { type: 'string', description: 'A sentence of detail.' },
            label: { type: 'string', description: 'Step number or date (timeline).' },
          },
          required: ['title'],
          additionalProperties: false,
        },
      },
    },
    ['items']
  ),
  Code: component(
    'Code',
    'A code sample.',
    {
      code: dynamicString('The code.'),
      language: { type: 'string', description: 'Language for highlighting, e.g. "typescript", "css", "html".' },
      title: dynamicString('An optional caption.'),
    },
    ['code']
  ),
  Embed: component(
    'Embed',
    'An embedded video or prototype (YouTube, Vimeo, Figma, CodePen, Storybook) from the provided content.',
    {
      url: dynamicString('The https URL to embed.'),
      title: dynamicString('What it is.'),
      caption: dynamicString('An optional caption.'),
    },
    ['url']
  ),
};

/** Guidance the agent SDK adds to the model's instructions. */
export const INSTRUCTIONS = `Answer questions about the site owner's work by building a short page from these blocks.

- The root component is a Page with id "root". Its children are the blocks, in order.
- Use 2 to 8 blocks. Lead with the answer, then the evidence.
- Use only facts, case study slugs, images, links and quotes from the provided content. Never invent numbers, clients, quotes or projects. If the content doesn't answer the question, say so in an Article.
- Point to the work with a CaseStudies block rather than describing every project.
- Write plainly, in the third person, with no marketing language.`;

/** The catalog document (A2UI v1.0 catalog definition). */
export function buildCatalog(id: string = catalogId()) {
  const names = Object.keys(COMPONENTS);
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: id,
    catalogId: id,
    protocolVersion: A2UI_VERSION,
    title: 'Portfolio blocks',
    description: 'The blocks the site renders, for answers about the work.',
    instructions: INSTRUCTIONS,
    components: COMPONENTS,
    $defs: {
      Image: {
        type: 'object',
        description: 'An image from the provided content.',
        properties: {
          url: { type: 'string', description: 'The image URL exactly as given in the content.' },
          alt: { type: 'string', description: 'What the image shows.' },
        },
        required: ['url', 'alt'],
        additionalProperties: false,
      },
      anyComponent: {
        oneOf: names.map((name) => ({ $ref: `#/components/${name}` })),
        discriminator: { propertyName: 'component' },
      },
      anyFunction: { not: {} },
    },
  };
}
