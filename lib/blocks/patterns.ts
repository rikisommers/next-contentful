/**
 * Patterns and page types.
 *
 * A pattern is a named, reusable sequence of blocks (a section: "Problem with evidence",
 * "Results"). A page type is a scenario (portfolio case study, blog post, landing page, shop)
 * built from patterns in order. Both are plain block data (`./types`), so they render with
 * `PostBody` whatever the source (Contentful, Markdown, an AI response). The sample copy says what
 * to write in each block, so they double as writing guides. Case-study patterns follow the arcs in
 * the case-study skill (`.claude/skills/case-study/reference/storytelling.md`); keep the two in step.
 *
 * Shown on the component preview page (`BlockPreviewGrid`). Images are labelled placeholders that
 * say what to capture.
 */
import type { BlockData, Media, RichDocument } from './types';

export interface Pattern {
  id: string;
  title: string;
  /** When to use it. */
  summary: string;
  /** Portfolio case studies (recruiters) or blog posts (peers). */
  audience: 'portfolio' | 'blog' | 'both';
  blocks: BlockData[];
}

/** A grey image that names what to capture. */
export function placeholderMedia(label: string, width = 1600, height = 1000): Media {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="#8884"/>` +
    `<text x="50%" y="50%" fill="#888" font-family="system-ui,sans-serif" font-size="${Math.round(width / 28)}" text-anchor="middle" dominant-baseline="middle">${label.replace(/[<>&"]/g, '')}</text>` +
    `</svg>`;
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, description: label, contentType: 'image/svg+xml', width, height };
}

/** A rich-text document of plain paragraphs. */
export function paragraphs(...texts: string[]): RichDocument {
  return {
    nodeType: 'document',
    data: {},
    content: texts.map((value) => ({
      nodeType: 'paragraph',
      data: {},
      content: [{ nodeType: 'text', value, marks: [], data: {} }],
    })),
  } as RichDocument;
}

/** Sections of case studies and blog posts. */
const CASE_STUDY_PATTERNS: Pattern[] = [
  {
    id: 'opener',
    title: 'Opener',
    summary: 'Every case study starts here. A reader who stops after these two blocks knows the problem, the role and the result.',
    audience: 'both',
    blocks: [
      { type: 'hero', tag: 'Discipline', title: 'A headline that states the __result__', content: 'One line on who it was for and what changed.' },
      {
        type: 'intro',
        client: 'Client or "Personal"',
        role: 'What you did, as activities',
        duration: 'How long',
        overview: 'The problem, the goal and the result in three sentences. Business impact first, with a timeframe.',
      },
    ],
  },
  {
    id: 'problem-evidence',
    title: 'Problem with evidence',
    summary: 'Show the problem was real: who felt it, what it cost, and the artefact that proves it.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'Problem', content: 'A finding, not a label: "Audited 6 products and found 14 button styles"' },
      { type: 'article', title: 'Why it mattered', body: paragraphs('Who was affected and what it cost the business (time, money, risk).', 'The goal: what success looked like.') },
      {
        type: 'images',
        maxCols: 3,
        media: [placeholderMedia('Audit 1'), placeholderMedia('Audit 2'), placeholderMedia('Audit 3')],
      },
    ],
  },
  {
    id: 'decision',
    title: 'Key decision',
    summary: 'One decision, the option you rejected and why. Reviewers look for judgement.',
    audience: 'both',
    blocks: [
      { type: 'header', title: 'Approach', content: 'The decision as an outcome: "Replaced brand forks with three token tiers"' },
      { type: 'article', title: 'The trade-off', body: paragraphs('What you chose, what you rejected, and the reason in one sentence each.') },
      { type: 'image', title: 'A caption that says what to look at', image: placeholderMedia('Diagram or short loop') },
    ],
  },
  {
    id: 'process-timeline',
    title: 'Process timeline',
    summary: 'Three or four steps in order, when the sequence is the story (a migration, a rollout).',
    audience: 'both',
    blocks: [
      { type: 'header', title: 'Process', content: 'What the steps achieved: "Migrated 6 products without a code freeze"' },
      {
        type: 'list',
        listType: 'timeline',
        items: [
          { number: '01', title: 'First step', content: 'What happened and why it came first.' },
          { number: '02', title: 'Second step', content: 'What it unblocked.' },
          { number: '03', title: 'Third step', content: 'How it finished.' },
        ],
      },
    ],
  },
  {
    id: 'research-insight',
    title: 'Research insight',
    summary: 'What you learned from people, backed by one anonymised quote.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'Research', content: 'The finding: "Members abandoned verification at the ID upload step"' },
      { type: 'article', title: 'What we found', body: paragraphs('Method, who took part and the one insight that changed the design.') },
      { type: 'quote', content: 'A short, real quote from a participant.', author: 'Participant', title: 'Role, anonymised' },
    ],
  },
  {
    id: 'before-after',
    title: 'Before and after',
    summary: 'Insights as a short list, then the change side by side.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'Design', content: 'What the redesign fixed' },
      {
        type: 'list',
        listType: 'feature',
        items: [
          { title: 'Insight one', content: 'What it changed.' },
          { title: 'Insight two', content: 'What it changed.' },
          { title: 'Insight three', content: 'What it changed.' },
        ],
      },
      { type: 'images', maxCols: 2, media: [placeholderMedia('Before'), placeholderMedia('After')] },
    ],
  },
  {
    id: 'living-artefact',
    title: 'Living artefact',
    summary: 'Let readers try the real thing (Figma prototype, Storybook, CodePen) instead of a screenshot of it.',
    audience: 'both',
    blocks: [
      { type: 'header', title: 'Try it', content: 'What the artefact proves: "Tested two flows with 8 members; the shorter one won"' },
      { type: 'article', title: 'What to try', body: paragraphs('What to click and what to notice.') },
      { type: 'embed', title: 'Prototype', url: 'about:blank', caption: 'Prototype, Storybook or CodePen URL' },
    ],
  },
  {
    id: 'how-it-works',
    title: 'How it works',
    summary: 'For blog posts: the technique, the code that matters, then the gotchas a peer would hit.',
    audience: 'blog',
    blocks: [
      { type: 'header', title: 'How it works', content: 'The technique in one line' },
      { type: 'article', title: 'The idea', body: paragraphs('The approach and why it works, before any code.') },
      { type: 'code', title: 'The part worth copying', language: 'typescript', code: "export function example(input: string) {\n  return input.trim();\n}" },
      { type: 'article', title: 'Gotchas', body: paragraphs('What broke on the way and how to avoid it.') },
    ],
  },
  {
    id: 'results',
    title: 'Results',
    summary: 'Measured outcomes with timeframes, business impact first. Label estimates.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'Results', content: 'The headline outcome' },
      {
        type: 'list',
        listType: 'results',
        items: [
          { title: '−40%', content: 'Business impact, with a timeframe.' },
          { title: '3 days', content: 'Team or user benefit (estimate).' },
          { title: '6 products', content: 'Reach or adoption.' },
        ],
      },
      { type: 'quote', content: 'What a stakeholder said about the result.', author: 'Name', title: 'Role' },
    ],
  },
];

const sampleArticle = (n: number) => ({
  slug: `sample-${n}`,
  title: `Item ${n} title`,
  subtitle: 'One line on what it is',
  tags: ['Tag'],
  img: placeholderMedia(`Item ${n} image`, 1200, 900),
});

const articles = (title: string, content: string, display: 'grid' | 'list' = 'grid'): BlockData[] => [
  { type: 'header', title, content },
  { type: 'articles', display, articles: [1, 2, 3, 4].map(sampleArticle) },
];

/** Sections of other pages: home, indexes, about, shop. */
const SITE_PATTERNS: Pattern[] = [
  {
    id: 'work-grid',
    title: 'Work grid',
    summary: 'Selected work as tiles; the theme picks the grid style.',
    audience: 'both',
    blocks: articles('Work', 'Selected work, newest first'),
  },
  {
    id: 'writing-list',
    title: 'Writing list',
    summary: 'Posts as a text list, for readers who scan titles.',
    audience: 'blog',
    blocks: articles('Writing', 'Notes on how the work was built', 'list'),
  },
  {
    id: 'statement',
    title: 'Statement',
    summary: 'One sentence on what you do and for whom, then the detail.',
    audience: 'both',
    blocks: [
      { type: 'header', title: 'About', content: 'What you do and for whom, in one sentence' },
      { type: 'article', title: 'Background', body: paragraphs('Experience, the kind of problems you take on, and how you work.') },
    ],
  },
  {
    id: 'experience',
    title: 'Experience',
    summary: 'Roles in order as a timeline.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'Experience', content: 'Where you have worked and what you did there' },
      {
        type: 'list',
        listType: 'timeline',
        items: [
          { number: 'Year', title: 'Role, company', content: 'What you did and the outcome.' },
          { number: 'Year', title: 'Role, company', content: 'What you did and the outcome.' },
        ],
      },
    ],
  },
  {
    id: 'testimonial',
    title: 'Testimonial',
    summary: 'Social proof: one quote with a link onwards.',
    audience: 'both',
    blocks: [{ type: 'quote', content: 'What a client or colleague said.', author: 'Name', title: 'Role', callToAction: { title: 'Get in touch', slug: '/' } }],
  },
  {
    id: 'product-grid',
    title: 'Product grid',
    summary: 'Products as tiles. Uses article tiles until a product block exists (no price or buy button yet).',
    audience: 'both',
    blocks: articles('Shop', 'What is for sale'),
  },
  {
    id: 'features',
    title: 'Features',
    summary: 'Three reasons to choose it, as a feature list.',
    audience: 'both',
    blocks: [
      { type: 'header', title: 'Why', content: 'What makes it worth it' },
      {
        type: 'list',
        listType: 'feature',
        items: [
          { title: 'Benefit one', content: 'What it means for the buyer.' },
          { title: 'Benefit two', content: 'What it means for the buyer.' },
          { title: 'Benefit three', content: 'What it means for the buyer.' },
        ],
      },
    ],
  },
  {
    id: 'requirements-evidence',
    title: 'Requirements and evidence',
    summary: 'A pitch: each requirement from the job ad with one sentence of proof from published work. Requirements without evidence are left out, not stretched.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'What the role needs', content: 'Where I have done it before' },
      {
        type: 'list',
        listType: 'results',
        items: [
          { title: 'A requirement from the ad', content: 'One sentence of proof, from the case study that shows it.' },
          { title: 'Another requirement', content: 'One sentence of proof, from the case study that shows it.' },
          { title: 'A third requirement', content: 'One sentence of proof, from the case study that shows it.' },
        ],
      },
    ],
  },
  {
    id: 'relevant-work',
    title: 'Most relevant work',
    summary: 'A pitch: the two or three case studies that best answer the ad, most relevant first.',
    audience: 'portfolio',
    blocks: [
      { type: 'header', title: 'The work', content: 'The projects closest to this role' },
      { type: 'articles', display: 'grid', articles: [1, 2, 3].map(sampleArticle) },
    ],
  },
  {
    id: 'next-step',
    title: 'Next step',
    summary: 'Ends a pitch: the CV and how to get in touch.',
    audience: 'portfolio',
    blocks: [{ type: 'article', title: 'Next step', body: paragraphs('A line inviting a conversation, with links to the CV and contact details.') }],
  },
];

export const PATTERNS: Pattern[] = [...CASE_STUDY_PATTERNS, ...SITE_PATTERNS];

export const getPattern = (id: string): Pattern | undefined => PATTERNS.find((p) => p.id === id);

export interface PageType {
  id: string;
  title: string;
  /** Who the page is for and what it should get them to do. */
  summary: string;
  /** Pattern ids, in order. */
  sections: string[];
  /** What the scenario needs that no block does yet. */
  gaps?: string[];
}

export const PAGE_TYPES: PageType[] = [
  {
    id: 'portfolio-case-study',
    title: 'Portfolio case study',
    summary: 'For recruiters and employers: problem, goal, role and business result in about 3 minutes.',
    sections: ['opener', 'problem-evidence', 'decision', 'process-timeline', 'results'],
  },
  {
    id: 'ux-case-study',
    title: 'UX case study',
    summary: 'A portfolio case study led by research: insight, test, change.',
    sections: ['opener', 'research-insight', 'before-after', 'living-artefact', 'results'],
  },
  {
    id: 'blog-post',
    title: 'Blog post',
    summary: 'For peers: context, approach, how it works, gotchas, what to reuse.',
    sections: ['opener', 'decision', 'how-it-works', 'living-artefact'],
  },
  {
    id: 'portfolio-home',
    title: 'Portfolio home',
    summary: 'Who you are, the work, proof, and a way to get in touch.',
    sections: ['opener', 'work-grid', 'testimonial'],
  },
  {
    id: 'blog-index',
    title: 'Blog index',
    summary: 'A short statement, then every post.',
    sections: ['statement', 'writing-list'],
  },
  {
    id: 'about',
    title: 'About / bio',
    summary: 'Background, experience and a quote; links to the CV.',
    sections: ['statement', 'experience', 'testimonial'],
  },
  {
    id: 'shop-landing',
    title: 'Shop landing',
    summary: 'What is for sale, why to buy it, and proof.',
    sections: ['opener', 'product-grid', 'features', 'testimonial'],
    gaps: ['Product block (price, variants, stock)', 'Buy or add-to-cart action', 'Product schema (JSON-LD) and a checkout'],
  },
  {
    id: 'pitch',
    title: 'Tailored pitch',
    summary: 'For one job ad: the role in the headline, each requirement matched to evidence, the most relevant work, then the CV. Generated at /a2ui/pitch in development and reviewed before sending.',
    sections: ['opener', 'requirements-evidence', 'relevant-work', 'testimonial', 'next-step'],
  },
];

/** A page type's blocks: its patterns' blocks, in order. Unknown pattern ids are skipped. */
export function pageTypeBlocks(pageType: PageType): BlockData[] {
  return pageType.sections.flatMap((id) => getPattern(id)?.blocks ?? []);
}
