import type { GetStaticPaths, GetStaticProps } from "next";
import {
  getLandingPage,
  getAllHomePageSlugs,
  getFooter,
  getAllBlogTags,
  type ContentfulEntry,
} from "../lib/contentful/api";
import LandingPage from "../components/landingPage";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { getGlobalProps, REVALIDATE_SECONDS } from "../lib/contentful/global";

const hasHero = (items?: { __typename?: string }[] | null) =>
  (items ?? []).some((item) => item.__typename === "BlockHero");

interface LandingProps {
  slug: string;
  preview: boolean;
  data: ContentfulEntry;
  tags: string[];
  footerData: ContentfulEntry | null;
}

/** A Contentful landing page (`home` content type): /work, /blog, /bio and so on. */
const HomePage = ({ data, footerData, tags, slug }: LandingProps) => {
  return (
    <Layout>
      {/* Every page needs one h1; heroes provide it, otherwise use the page title. */}
      {!hasHero(data.csblocksCollection?.items) && (
        <h1 className="sr-only">{data.title || slug}</h1>
      )}
      <SEOMeta
        home={slug === "home"}
        profilePage={slug === "bio"}
        canonical={slug === "home" ? "/" : undefined}
        title={data.title || slug}
        description={data.description}
        image={data.heroImage?.url}
      />
      <ScrollContainer>
        <LandingPage data={data} footerData={footerData} tags={tags} />
      </ScrollContainer>
    </Layout>
  );
};

export const getStaticPaths: GetStaticPaths = async () => {
  const slugs = await getAllHomePageSlugs();
  return {
    paths: slugs.filter(({ slug }) => slug).map(({ slug }) => `/${slug}`),
    fallback: false,
  };
};

export const getStaticProps: GetStaticProps<LandingProps, { slug: string }> = async ({ params, preview = false }) => {
  const slug = params?.slug ?? "";

  const [data, footerData, tags, globalProps] = await Promise.all([
    getLandingPage(slug),
    getFooter(),
    getAllBlogTags(),
    getGlobalProps(),
  ]);

  if (!data) {
    return { notFound: true, revalidate: 60 };
  }

  return {
    props: {
      slug,
      preview,
      data,
      tags,
      footerData: footerData || null,
      ...globalProps,
    },
    revalidate: REVALIDATE_SECONDS,
  };
};


export default HomePage;