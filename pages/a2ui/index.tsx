import { useMemo, useState } from "react";
import type { GetStaticProps } from "next";
import Layout from "../../components/layout";
import ScrollContainer from "../../components/utils/scroll-container";
import SEOMeta from "../../components/seo/seo-meta";
import PostBody from "../../components/post/post-body";
import { getGlobalProps } from "../../lib/contentful/global";
import { getTaggedArticles } from "../../lib/contentful/api";
import { catalogId, CATALOG_PATH } from "../../lib/a2ui/catalog";
import { applyMessages, type A2uiMessage, type Issue } from "../../lib/a2ui/surface";
import { sampleMessages } from "../../lib/a2ui/sample";
import { blocksFromA2ui } from "../../lib/blocks/from-a2ui";
import type { ArticleSummary } from "../../lib/blocks/types";

interface A2uiPreviewProps {
  messages: A2uiMessage[];
  articles: Record<string, ArticleSummary>;
  id: string;
}

/**
 * A sample A2UI answer rendered with the site's blocks. Move the slider to apply the
 * messages one at a time, as they would stream in. Development only: 404 when deployed.
 */
export default function A2uiPreview({ messages, articles, id }: A2uiPreviewProps) {
  const [applied, setApplied] = useState(messages.length);
  const { blocks, issues } = useMemo(() => {
    const found: Issue[] = [];
    const surfaces = applyMessages(messages.slice(0, applied), found);
    const surface = surfaces["sample-answer"];
    return { blocks: surface ? blocksFromA2ui(surface, { catalogId: id, articles }, found) : [], issues: found };
  }, [messages, applied, articles, id]);

  return (
    <Layout>
      <SEOMeta title="A2UI preview" description="A sample A2UI answer rendered with the site's blocks." noindex />
      <ScrollContainer>
        <main id="main-content" className="flex flex-col gap-8 py-32">
          <div className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
            <h1 className="text-4xl font-bold">A2UI preview</h1>
            <p>
              Catalog: <a href={CATALOG_PATH} className="underline">{id}</a>
            </p>
            <label className="flex flex-col gap-2">
              <span>
                Messages applied: {applied} of {messages.length}
              </span>
              <input type="range" min={0} max={messages.length} value={applied} onChange={(e) => setApplied(Number(e.target.value))} />
            </label>
            {issues.length > 0 && (
              <div role="status" className="p-4 rounded-lg bg-[var(--surface1)]">
                <h2 className="mb-2 text-sm text-[var(--subtext-color)]">Left out</h2>
                <ul className="pl-5 text-sm list-disc">
                  {issues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {blocks.length > 0 && <PostBody blocks={blocks} firstHeading="h2" />}
          <details className="mx-auto w-[min(65ch,calc(100%-4rem))]">
            <summary className="cursor-pointer">Messages</summary>
            <pre className="overflow-x-auto p-4 mt-2 text-xs rounded-lg bg-[var(--surface1)]">{JSON.stringify(messages.slice(0, applied), null, 2)}</pre>
          </details>
        </main>
      </ScrollContainer>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<A2uiPreviewProps> = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  const list = await getTaggedArticles();
  const articles = Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a]));
  const id = catalogId();
  return { props: { messages: sampleMessages(list, id), articles, id, ...(await getGlobalProps()) } };
};
