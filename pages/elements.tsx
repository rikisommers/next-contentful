import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { GetStaticProps } from "next";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { getGlobalProps } from "../lib/contentful/global";
import { getTaggedArticles } from "../lib/contentful/api";
import { catalogId } from "../lib/a2ui/catalog";
import { sampleMessages } from "../lib/a2ui/sample";
import type { A2uiMessage, Issue } from "../lib/a2ui/surface";
import type { ArticleSummary } from "../lib/blocks/types";

interface ElementsPreviewProps {
  messages: A2uiMessage[];
  articles: Record<string, ArticleSummary>;
  id: string;
}

/**
 * The sample A2UI answer rendered by the Lit elements (`<pf-page>`), for comparing with the React
 * blocks at /a2ui. Development only: 404 when deployed.
 */
export default function ElementsPreview({ messages, articles, id }: ElementsPreviewProps) {
  const host = useRef<HTMLDivElement>(null);
  const [issues, setIssues] = useState<Issue[]>([]);

  useEffect(() => {
    let page: HTMLElement | null = null;
    const onIssues = (e: Event) => setIssues((e as CustomEvent<Issue[]>).detail);
    import("../elements").then(() => {
      if (!host.current) return;
      page = Object.assign(document.createElement("pf-page"), { messages, articles, catalogId: id });
      page.addEventListener("pf-issues", onIssues);
      host.current.replaceChildren(page);
    });
    return () => {
      page?.removeEventListener("pf-issues", onIssues);
      page?.remove();
    };
  }, [messages, articles, id]);

  return (
    <Layout>
      <SEOMeta title="Lit elements preview" description="The sample A2UI answer rendered by the Lit elements." noindex />
      <ScrollContainer>
        <main id="main-content" className="flex flex-col gap-8 py-32">
          <div className="flex flex-col gap-4 mx-auto w-[min(65ch,calc(100%-4rem))]">
            <h1 className="text-4xl font-bold">Lit elements preview</h1>
            <p>
              The sample answer from <Link href="/a2ui" className="underline">/a2ui</Link>, rendered by <code>&lt;pf-page&gt;</code>.
            </p>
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
          <div ref={host} />
        </main>
      </ScrollContainer>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<ElementsPreviewProps> = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  const list = await getTaggedArticles();
  const articles = Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a]));
  const id = catalogId();
  return { props: { messages: sampleMessages(list, id), articles, id, ...(await getGlobalProps()) } };
};
