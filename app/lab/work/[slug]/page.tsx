import type { Metadata } from "next";
import { getTaggedArticles } from "../../../../lib/contentful/api";
import { CaseStudyView } from "../../_components/case-study";
import { loadCaseStudy } from "../../_components/load";
import { isEnabled } from "../../../../lib/flags";

export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  if (!isEnabled("appRouterLab")) return [];
  return (await getTaggedArticles()).map((a) => ({ slug: a.slug! }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { post } = await loadCaseStudy((await params).slug);
  return { title: post.title, description: post.subtitle };
}

/** A case study as a full page: a refresh or a shared link to /lab/work/<slug>. */
export default async function CaseStudyPage({ params }: Params) {
  const { slug } = await params;
  const { post, cover } = await loadCaseStudy(slug);
  return (
    <main id="main-content" className="pt-24 pb-16">
      <CaseStudyView slug={slug} title={post.title} cover={cover} csblocks={post.csblocksCollection} />
    </main>
  );
}
