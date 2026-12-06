import type { GetStaticProps } from "next";
import SEOMeta from "../../components/seo/seo-meta";
import { TagLinks, TagPageShell, type TagLink } from "../../components/tags/tag-page";
import { getFooter, getTaggedArticles, type ContentfulEntry } from "../../lib/contentful/api";
import { getGlobalProps, REVALIDATE_SECONDS } from "../../lib/contentful/global";
import { groupByTag } from "../../lib/tags";
import { notFoundUnless } from '../../lib/flags';

interface TopicsProps {
  tags: TagLink[];
  total: number;
  footerData: ContentfulEntry | null;
}

/** Every tag used on case studies and posts, most used first: /tags. */
export default function TopicsPage({ tags, total, footerData }: TopicsProps) {
  return (
    <TagPageShell
      blocks={[{ type: "hero", tag: "Topics", title: "Browse the work by topic", content: `${tags.length} topics across ${total} pieces of work.` }]}
      footerData={footerData}
      head={<SEOMeta title="Topics" description={`Case studies and posts grouped into ${tags.length} topics.`} />}
    >
      <div className="px-8 pb-16 mx-auto max-w-[1024px]">
        <TagLinks tags={tags} label="Topics" />
      </div>
    </TagPageShell>
  );
}

export const getStaticProps: GetStaticProps<TopicsProps> = async () => {
  const off = notFoundUnless('tags');
  if (off) return { ...off, revalidate: REVALIDATE_SECONDS };
  const [articles, footerData, globalProps] = await Promise.all([getTaggedArticles(), getFooter(), getGlobalProps()]);
  const tags = groupByTag(articles).map((g) => ({ tag: g.tag, slug: g.slug, count: g.items.length }));
  return {
    props: { tags, total: articles.length, footerData: footerData || null, ...globalProps },
    revalidate: REVALIDATE_SECONDS,
  };
};
