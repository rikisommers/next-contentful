import type { GetStaticPaths, GetStaticProps } from "next";
import { getCaseStudySlugs, getPost, getFooter, type ContentfulEntry } from "../../lib/contentful/api";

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

/** Contentful's `csblocksCollection`, as fetched (from the page props or /api/protected-post). */
type Blocks = unknown;

/** Article blocks, with a screen-reader h1 when no hero block provides one. */
function ArticleContent({ title, blocks }: { title?: string; blocks: Blocks }) {
  const plain = blocksFromContentful(blocks);
  const hasHero = plain.some((b) => b.type === "hero");
  return (
    <>
      {!hasHero && <h1 className="sr-only">{title}</h1>}
      {plain.length > 0 && (
        <ClipContainer>
          <PostBody blocks={plain} />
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
  footerData: ContentfulEntry | null;
}

/** A case study or blog post. Protected ones render a password gate instead of their blocks. */
export default function Post({ post, slug, footerData, listed = true }: PostProps) {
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
        {listed && !post?.protected && (
          <link rel="alternate" type="text/markdown" title="Markdown" href={articleMarkdownPath(slug)} />
        )}
      </SEOMeta>

      <SpeedInsights />
      <TransitionPage>
        <main id="main-content">
          {post?.protected ? (
            <PasswordGate slug={slug} title={post.title}>
              {(content: { csblocksCollection: Blocks }) => <ArticleContent title={post.title} blocks={content.csblocksCollection} />}
            </PasswordGate>
          ) : (
            <ArticleContent title={post?.title} blocks={post?.csblocksCollection} />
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
  const [footerData, globalProps] = await Promise.all([getFooter(), getGlobalProps()]);
  // Protected content stays out of the static page; PasswordGate fetches it after login.
  const post = entry.protected ? { ...entry, csblocksCollection: null } : entry;

  return {
    props: {
      slug,
      preview,
      post,
      // Unfinished or other-site case studies stay reachable but are not indexed.
      listed: isCaseStudyListed({
        blockCount: entry.csblocksCollection?.items?.length ?? 0,
        tags: (entry.contentfulMetadata?.tags ?? []).map((t: { id: string }) => t.id),
      }),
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
