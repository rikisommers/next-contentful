import type { GetStaticProps } from "next";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { PatternGallery } from "../components/blocks/block_pattern_gallery";
import { getGlobalProps } from "../lib/contentful/global";

/**
 * Page types and patterns (lib/blocks/patterns.ts), rendered with the current theme.
 * Development only: a deployed site returns 404.
 */
const PatternsPage = () => (
  <Layout>
    <SEOMeta title="Page types and patterns" description="Reusable page types and block patterns." noindex />
    <ScrollContainer>
      <div className="flex flex-col gap-12 py-32">
        <h1 className="mx-16 text-4xl font-bold">Page types and patterns</h1>
        <PatternGallery />
      </div>
    </ScrollContainer>
  </Layout>
);

export const getStaticProps: GetStaticProps = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  return { props: { ...(await getGlobalProps()) } };
};

export default PatternsPage;
