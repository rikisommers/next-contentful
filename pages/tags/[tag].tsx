import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import SEOMeta from "../../components/seo/seo-meta";
import { TagLinks, TagPageShell, type TagLink } from "../../components/tags/tag-page";
import { getFooter, getTaggedArticles, type ContentfulEntry } from "../../lib/contentful/api";
import { getGlobalProps, REVALIDATE_SECONDS } from "../../lib/contentful/global";
import { groupByTag } from "../../lib/tags";
import type { ArticleSummary, BlockData } from "../../lib/blocks/types";
import { isEnabled } from '../../lib/flags';

interface TagProps {
  tag: string;
  articles: ArticleSummary[];
  /** Other tags used on these articles, most shared first. */
  nearby: TagLink[];
  footerData: ContentfulEntry | null;
}

const countLabel = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"} of work`;

/** Every case study and post with one tag: /tags/<slug>. */
export default function TagPage({ tag, articles, nearby, footerData }: TagProps) {
  const blocks: BlockData[] = [
    { type: "hero", tag: "Topic", title: tag, content: countLabel(articles.length) },
    { type: "articles", display: "grid", articles },
  ];
  return (
    <TagPageShell
      blocks={blocks}
      footerData={footerData}
      head={<SEOMeta title={`${tag}: case studies and posts`} description={`${countLabel(articles.length)} tagged ${tag}.`} />}
    >
      <div className="flex flex-col gap-4 px-8 pb-16 mx-auto max-w-[1024px]">
        {nearby.length > 0 && (
          <>
            <h2 className="text-lg">Related topics</h2>
            <TagLinks tags={nearby} label="Related topics" />
          </>
        )}
        <Link href="/tags" className="text-sm underline text-[var(--subtext-color)]">
          All topics
        </Link>
      </div>
    </TagPageShell>
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  if (!isEnabled('tags')) return { paths: [], fallback: "blocking" };
  const groups = groupByTag(await getTaggedArticles());
  // New tags render on first request.
  return { paths: groups.map((g) => `/tags/${g.slug}`), fallback: "blocking" };
};

export const getStaticProps: GetStaticProps<TagProps, { tag: string }> = async ({ params }) => {
  if (!isEnabled('tags')) return { notFound: true, revalidate: 60 };
  const [articles, footerData, globalProps] = await Promise.all([getTaggedArticles(), getFooter(), getGlobalProps()]);
  const groups = groupByTag(articles);
  const group = groups.find((g) => g.slug === params?.tag);
  if (!group) return { notFound: true, revalidate: 60 };

  const nearby = groupByTag(group.items)
    .filter((g) => g.slug !== group.slug)
    .slice(0, 12)
    .map((g) => ({ tag: g.tag, slug: g.slug, count: g.items.length }));

  return {
    props: { tag: group.tag, articles: group.items, nearby, footerData: footerData || null, ...globalProps },
    revalidate: REVALIDATE_SECONDS,
  };
};
