import Layout from "../components/layout";
import type { GetStaticProps } from "next";
import { getFooter, getLandingPage, type ContentfulEntry } from "../lib/contentful/api";
import ScrollContainer from "../components/utils/scroll-container";
import LandingPage from "../components/landingPage";
import SEOMeta from "../components/seo/seo-meta";
import { getGlobalProps, REVALIDATE_SECONDS } from "../lib/contentful/global";

interface IndexProps {
  data: ContentfulEntry | null;
  footerData: ContentfulEntry | null;
}

const Index = ({ data, footerData }: IndexProps) => {
  if (!data) {
    return (
      <Layout>
        <SEOMeta home />
        <div className="flex justify-center items-center min-h-screen">
          <p className="text-lg">No content available for the current space.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOMeta
        home
        title={data.title}
        description={data.description}
        image={data.heroImage?.url}
      />
      <ScrollContainer>
        <LandingPage data={data} footerData={footerData} />
      </ScrollContainer>
    </Layout>
  );
};

export const getStaticProps: GetStaticProps<IndexProps> = async () => {
  const [landingPageData, footerData, globalProps] = await Promise.all([
    getLandingPage("home"),
    getFooter(),
    getGlobalProps(),
  ]);

  return {
    props: {
      data: landingPageData || null,
      footerData: footerData || null,
      ...globalProps,
    },
    revalidate: REVALIDATE_SECONDS,
  };
};

export default Index;
