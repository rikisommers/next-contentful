/**
 * Contentful GraphQL blocks (`csblocksCollection` items, see `queries/fragments.ts`) to plain
 * block data (`./types`). The only place that knows Contentful's shapes: collection wrappers,
 * enum fields stored as one-item arrays, nulls for empty fields and legacy field names.
 */
import type {
  ArticleSummary,
  BlockData,
  Hotspot,
  InfoMessage,
  ListItem,
  Media,
  RichDocument,
} from './types';

type Raw = Record<string, unknown> | null | undefined;

const text = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);
const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
/** Contentful enum fields are arrays (`["results"]`); older entries hold a plain string. */
const first = (v: unknown): string | undefined => text(Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const items = <T>(collection: unknown): T[] =>
  ((collection as { items?: (T | null)[] } | null)?.items ?? []).filter((x): x is T => x != null);

/** Drops undefined keys so the result serialises cleanly (getStaticProps rejects undefined). */
function clean<const T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function mediaFromContentful(asset: Raw): Media | undefined {
  const url = text(asset?.url);
  if (!url) return undefined;
  return clean({
    url,
    title: text(asset?.title),
    description: text(asset?.description),
    contentType: text(asset?.contentType),
    width: num(asset?.width),
    height: num(asset?.height),
  });
}

const mediaList = (collection: unknown): Media[] =>
  items<Raw>(collection).map(mediaFromContentful).filter((m): m is Media => !!m);

function articleSummary(raw: Record<string, unknown>): ArticleSummary {
  const { img, __typename: _typename, ...rest } = raw;
  void _typename;
  return clean({ ...rest, img: mediaFromContentful(img as Raw) }) as ArticleSummary;
}

/** One Contentful block as plain block data, or `null` for an unknown or empty type. */
export function blockFromContentful(raw: Raw): BlockData | null {
  if (!raw) return null;
  switch (raw.__typename) {
    case 'BlockHero':
      return clean({
        type: 'hero',
        tag: text(raw.tag),
        title: text(raw.intro),
        content: text(raw.content),
        image: mediaFromContentful(raw.image as Raw),
        infoMessage: (raw.infoMessage as InfoMessage | null) ?? undefined,
      });
    case 'BlockIntro':
      return clean({
        type: 'intro',
        client: text(raw.client),
        role: text(raw.role),
        duration: text(raw.duration),
        overview: text(raw.overview),
        primaryPageHeader: bool(raw.primaryPageHeader),
      });
    case 'BlockHeader':
      return clean({
        type: 'header',
        title: text(raw.title),
        content: text(raw.content),
        primaryPageHeader: bool(raw.primaryPageHeader),
      });
    case 'BlockArticle':
      return clean({
        type: 'article',
        title: text(raw.title),
        body: ((raw.contentRich as { json?: RichDocument } | null)?.json) ?? undefined,
        text: text((raw.content as { content?: string } | null)?.content),
        media: mediaList(raw.imgCollection),
      });
    case 'BlockArticles':
    case 'BlockArticlesList':
      return clean({
        type: 'articles',
        display: raw.__typename === 'BlockArticles' ? 'grid' : 'list',
        layout: first(raw.type),
        filter: bool(raw.filter),
        articles: items<Record<string, unknown>>(raw.articlesCollection).map(articleSummary),
      });
    case 'BlockImage':
      return clean({
        type: 'image',
        title: text(raw.title),
        image: mediaFromContentful(raw.image as Raw),
        video: text(raw.video),
        size: first(raw.size) === 'full' ? 'full' : undefined,
      });
    case 'BlockImages':
      return clean({ type: 'images', media: mediaList(raw.imagesCollection), maxCols: num(raw.maxCols) });
    case 'BlockHotspotImage':
      return clean({
        type: 'hotspotImage',
        title: text(raw.title),
        imageUrl: text(raw.imageUrl),
        hotspots: ((raw.hotspots as { hotspots?: Hotspot[] } | null)?.hotspots ?? []).filter(Boolean),
      });
    case 'BlockQuote':
      return clean({
        type: 'quote',
        content: text(raw.content),
        title: text(raw.title),
        author: text(raw.author),
        authorImage: mediaFromContentful(raw.authorImage as Raw),
        callToAction: (raw.callToAction as { title?: string; slug?: string } | null) ?? undefined,
      });
    case 'BlockEmbed':
      return clean({
        type: 'embed',
        title: text(raw.title),
        url: text(raw.url),
        caption: text(raw.caption),
        displayFullWidth: bool(raw.displayFullWidth),
      });
    case 'BlockCode':
      return clean({
        type: 'code',
        title: text(raw.title),
        language: first(raw.type),
        code: typeof raw.code === 'string' ? raw.code : undefined,
        embedurl: text(raw.embedurl),
      });
    case 'BlockList':
      return clean({
        type: 'list',
        title: text(raw.title),
        content: text(raw.content),
        listType: first(raw.type),
        items: items<ListItem>(raw.itemsCollection).map((it) =>
          clean({ title: text(it.title), content: text(it.content), number: text(it.number) })
        ),
      });
    case 'BlockPreview':
      return { type: 'preview' };
    default:
      return null;
  }
}

/** A `csblocksCollection` as plain block data, in order, skipping unknown types. */
export function blocksFromContentful(collection: unknown): BlockData[] {
  return items<Raw>(collection)
    .map(blockFromContentful)
    .filter((b): b is BlockData => b !== null);
}
