import { CaseStudyView } from "../../../_components/case-study";
import { loadCaseStudy } from "../../../_components/load";
import LabModal from "../../../_components/modal";
import { getTaggedArticles } from "../../../../../lib/contentful/api";
import { isEnabled } from "../../../../../lib/flags";

export const revalidate = 300;

/** Prerendered like the full pages, so the modal opens from the cache and the cover can morph. */
export async function generateStaticParams() {
  if (!isEnabled("appRouterLab")) return [];
  return (await getTaggedArticles()).map((a) => ({ slug: a.slug! }));
}

/** A case study opened from the grid: the same view, in a modal over the grid. */
export default async function CaseStudyModal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { post, cover } = await loadCaseStudy(slug);
  return (
    <LabModal label={post.title ?? "Case study"}>
      <CaseStudyView slug={slug} title={post.title} cover={cover} csblocks={post.csblocksCollection} inModal />
    </LabModal>
  );
}
