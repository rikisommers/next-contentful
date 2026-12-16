import { useEffect, type ReactNode } from "react";
import type { GetStaticPaths, GetStaticProps } from "next";
import { getCaseStudySlugs, getPost, getFooter, getTaggedArticles, type ContentfulEntry } from "../../lib/contentful/api";

import PostBody from "../../components/post/post-body";
import BlockFooter from "../../components/blocks/block-footer";
import PasswordGate from "../../components/security/password-gate";
import ScrollContainer from "../../components/utils/scroll-container";
import TransitionPage from "../../components/transition/pageTransition";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ClipContainer } from "../../components/motion/clippath-container";
import SEOMeta from "../../components/seo/seo-meta";
import { isCaseStudyListed } from "../../lib/case-study-visibility";
import { articleMarkdownPath } from "../../lib/site";
import { blocksFromContentful } from "../../lib/blocks/from-contentful";
import { getGlobalProps, REVALIDATE_SECONDS } from "../../lib/contentful/global";
import { TagLinks } from "../../components/tags/tag-page";
import { tagSlug } from "../../lib/tags";
import { pickRelated } from "../../lib/related";
import type { ArticleSummary, BlockData } from "../../lib/blocks/types";
import { isEnabled } from "../../lib/flags";
import { formatDate } from "../../elements/components/relative-time";
import { sectionList } from "../../lib/blocks/sections";
import { useThemeContext } from "../../components/context/themeContext";

/** Contentful's `csblocksCollection`, as fetched (from the page props or /api/protected-post). */
type Blocks = unknown;

/** A case study needs this many sections before the section nav is worth showing. */
const MIN_SECTIONS = 2;

/**
 * The section nav, when the theme turns it on (`sectionNav`: the edge its rail sits on, or
 * "none"): a link to each section of the article, the current one marked as the page scrolls.
 * Wide screens only; narrower ones have no room beside the text.
 */
function SectionNav({ blocks }: { blocks: BlockData[] }) {
  const { currentTheme } = useThemeContext();
  const side = currentTheme.data.sectionNav === "left" ? "left" : currentTheme.data.sectionNav === "right" ? "right" : null;
  const sections = side ? sectionList(blocks) : [];
  const show = sections.length >= MIN_SECTIONS;

  useEffect(() => {
    if (show) import("../../elements/components/pf-section-nav");
  }, [show]);

  if (!show) return null;
  return (
    <pf-section-nav
      side={side ?? "right"}
      label="Sections"
      className={`hidden xl:block fixed top-1/2 -translate-y-1/2 z-40 ${side === "left" ? "left-4" : "right-4"}`}
    >
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`}>
          {s.label}
        </a>
      ))}
    </pf-section-nav>
  );
}

/** Article blocks, with a screen-reader h1 when no hero block provides one. */
function ArticleContent({ title, blocks, after }: { title?: string; blocks: Blocks; after?: ReactNode }) {
  const plain = blocksFromContentful(blocks);
  const hasHero = plain.some((b) => b.type === "hero");
  return (
    <>
      {!hasHero && <h1 className="sr-only">{title}</h1>}
      <SectionNav blocks={plain} />
      {plain.length > 0 && (
        <ClipContainer>
          <PostBody blocks={plain} />
          {after}
        </ClipContainer>
      )}
    </>
  );
}

interface PostProps {
  slug: string;
  preview: boolean;
  post: ContentfulEntry;
  /** False for unfinished or other-site case studies: reachable, not indexed. */
  listed: boolean;
  /** Picked in Contentful's `related` field first, then case studies sharing tags. */
  related: ArticleSummary[];
  /** Feature flags read at build time (lib/flags.ts): Topics links and the Markdown alternate. */
  features?: { tags: boolean; markdown: boolean };
  footerData: ContentfulEntry | null;
}

/** A case study or blog post. Protected ones render a password gate instead of their blocks. */
export default function Post({ post, slug, footerData, listed = true, related = [], features = { tags: true, markdown: true } }: PostProps) {
  // Listed, public articles appear on their tag pages, so these links always resolve.
  const topics =
    features.tags && listed && !post?.protected && (post?.tags?.length ?? 0) > 0 ? (
      <div className="flex flex-col gap-3 pb-16 mx-auto w-[min(65ch,calc(100%-4rem))]">
        <h2 className="text-sm text-[var(--subtext-color)]">Topics</h2>
        <TagLinks
          label="Topics"
          tags={(post.tags as string[])
            .map((tag) => ({ tag: tag.trim(), slug: tagSlug(tag) }))
            .filter((t, i, all) => t.slug && all.findIndex((o) => o.slug === t.slug) === i)}
        />
      </div>
    ) : null;

  useEffect(() => {
    import("../../elements/components/pf-relative-time");
  }, []);
  // The visible date matches the JSON-LD's dateModified. The server's text is fixed to UTC so it
  // hydrates the same everywhere; the element then says it relative to now.
  const modified = post?.sys?.publishedAt;
  const updated = modified ? (
    <p className="pb-8 mx-auto w-[min(65ch,calc(100%-4rem))] text-sm text-[var(--subtext-color)]">
      Updated{" "}
      <pf-relative-time>
        <time dateTime={modified}>{formatDate(new Date(modified), "en", "UTC")}</time>
      </pf-relative-time>
    </p>
  ) : null;

  const relatedBlocks: BlockData[] = related.length
    ? [
        { type: "header", title: "Related", content: "More work like this" },
        { type: "articles", display: "grid", articles: related },
      ]
    : [];
  const after = (
    <>
      {updated}
      {topics}
      {relatedBlocks.length > 0 && <PostBody blocks={relatedBlocks} anchors={false} />}
    </>
  );

  return (
    <ScrollContainer>
      <SEOMeta
        title={post?.title}
        description={post?.subtitle}
        image={post?.img}
        imageFocus={post?.socialFocus}
        article
        publishedTime={post?.sys?.firstPublishedAt}
        modifiedTime={post?.sys?.publishedAt}
        skills={post?.tags ?? []}
        noindex={!listed || !!post?.protected}
      >
        {features.markdown && listed && !post?.protected && (
          <link rel="alternate" type="text/markdown" title="Markdown" href={articleMarkdownPath(slug)} />
        )}
      </SEOMeta>

      {isEnabled("speedInsights") && <SpeedInsights />}
      <TransitionPage>
        <main id="main-content">
          {post?.protected ? (
            <PasswordGate slug={slug} title={post.title}>
              {(content: { csblocksCollection: Blocks }) => <ArticleContent title={post.title} blocks={content.csblocksCollection} />}
            </PasswordGate>
          ) : (
            <ArticleContent title={post?.title} blocks={post?.csblocksCollection} after={after} />
          )}
        </main>

        {footerData && <BlockFooter data={footerData} />}
      </TransitionPage>
    </ScrollContainer>
  );
}

export const getStaticProps: GetStaticProps<PostProps, { slug: string }> = async ({ params, preview = false }) => {
  const slug = params?.slug ?? "";
  const entry = await getPost(slug, preview);
  if (!entry) {
    return { notFound: true };
  }
  const listed = isCaseStudyListed({
    blockCount: entry.csblocksCollection?.items?.length ?? 0,
    tags: (entry.contentfulMetadata?.tags ?? []).map((t: { id: string }) => t.id),
  });
  // Related work is shown on listed, public articles, like the Topics row.
  const showRelated = listed && !entry.protected && isEnabled("related");
  const [footerData, globalProps, candidates] = await Promise.all([
    getFooter(),
    getGlobalProps(),
    showRelated ? getTaggedArticles() : Promise.resolve([]),
  ]);
  const picked = (entry.relatedCollection?.items ?? []).map((item: { slug?: string } | null) => item?.slug).filter(Boolean) as string[];
  const related = showRelated ? pickRelated({ slug, tags: entry.tags }, picked, candidates) : [];
  // Protected content stays out of the static page; PasswordGate fetches it after login.
  const post = entry.protected ? { ...entry, csblocksCollection: null } : entry;

  return {
    props: {
      slug,
      preview,
      post,
      // Unfinished or other-site case studies stay reachable but are not indexed.
      listed,
      related,
      features: { tags: isEnabled("tags"), markdown: isEnabled("llmsFiles") },
      footerData: footerData || null,
      ...globalProps,
    },
    revalidate: REVALIDATE_SECONDS,
  };
};

export const getStaticPaths: GetStaticPaths = async () => {
  const slugs = await getCaseStudySlugs();
  return {
    paths: slugs.map(({ slug }) => `/articles/${slug}`),
    fallback: "blocking",
  };
};
