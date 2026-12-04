import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import BlockQuote from "../blocks/block-quote";
import BlockImg from "../blocks/block-img";
import BlockEmbed from "../blocks/block-embed";
import BlockImages from "../blocks/block-images";
import BlockHotspotImg from "../blocks/block-hotspot-image";
import BlockList from "../blocks/block-list";
import BlockArticle from "../blocks/block-article";
import BlockArticlesList from "../blocks/block-articles-list";
import BlockArticlesGrid from "../blocks/block-articles-grid";
import BlockHeader from "../blocks/block-header";
import BlockHero from "../blocks/block-hero";
import BlockIntro from "../blocks/block-intro";
import { useThemeContext } from "../context/themeContext";
import type {
  BlockArticleData,
  BlockArticlesData,
  BlockCodeData,
  BlockEmbedData,
  BlockHeaderData,
  BlockHotspotImageData,
  BlockImageData,
  BlockImagesData,
  BlockIntroData,
  BlockListData,
  BlockQuoteData,
  ContentfulAsset,
  InfoMessage,
} from "../../lib/contentful/types";

// Heavy, rarely-used blocks (Prism, generated component previews) load in their own chunks.
const BlockCode = dynamic(() => import("../blocks/block-code"));
const BlockPreviewGrid = dynamic(() =>
  import("../blocks/block_preview_grid").then((m) => m.BlockPreviewGrid)
);

interface BlockHeroData {
  title?: string;
  intro?: string;
  tag?: string;
  content?: string;
  image?: ContentfulAsset;
  infoMessage?: InfoMessage;
}

/** One entry of a `csblocksCollection`, discriminated by its GraphQL `__typename`. */
export type CsBlock =
  | ({ __typename: "BlockHero" } & BlockHeroData)
  | ({ __typename: "BlockHeader" } & BlockHeaderData)
  | { __typename: "BlockPreview" }
  | ({ __typename: "BlockArticle" } & BlockArticleData)
  | ({ __typename: "BlockArticles" | "BlockArticlesList" } & BlockArticlesData)
  | ({ __typename: "BlockImage" } & BlockImageData)
  | ({ __typename: "BlockHotspotImage" } & BlockHotspotImageData)
  | ({ __typename: "BlockImages" } & BlockImagesData)
  | ({ __typename: "BlockQuote" } & BlockQuoteData)
  | ({ __typename: "BlockEmbed" } & BlockEmbedData)
  | ({ __typename: "BlockCode" } & BlockCodeData)
  | ({ __typename: "BlockList" } & BlockListData)
  | ({ __typename: "BlockIntro" } & BlockIntroData);

const WIDTH_CLASSES: Record<string, string> = {
  fluid: "w-full mx-auto", // No max width constraint
  large: "max-w-[1280px] mx-auto", // Equivalent to previous max-w-screen-xl
  small: "max-w-[768px] mx-auto", // Equivalent to previous max-w-screen-md
  medium: "max-w-[1024px] mx-auto", // Equivalent to previous max-w-screen-lg
};

const ArticleWrapper = ({ children }: { children?: ReactNode }) => {
  const { currentTheme } = useThemeContext();
  return (
    <div className={`mx-auto pb-12 px-8
      ${currentTheme.data.navPosition === 'leftCenter' ? 'pl-32 pr-24' : ''}
      ${currentTheme.data.navPosition === 'rightCenter' ? 'pl-24 pr-32' : ''}
    `}>
      
      {children}
    </div>
  )
}


interface PostBodyProps {
  /** Blocks come straight from GraphQL; each is narrowed by its `__typename`. */
  content: { items?: ReadonlyArray<{ __typename?: string }> | null } | null | undefined;
  tags?: string[];
}

/**
 * Renders a list of Contentful blocks.
 * @param {Object} props
 * @param {{items?: Object[]} | null | undefined} props.content - The `csblocksCollection` to render
 * @param {string[]} [props.tags] - Case study tags, for blocks that filter by tag
 */
export default function PostBody({ content, tags }: PostBodyProps) {
  const { currentTheme } = useThemeContext();
  const items = (content?.items ?? []) as CsBlock[];
  // Tailwind v4 max-width classes, defaulting to 'medium'
  const width = String(currentTheme.data.pageWidth || "medium");

  return (
    <div className={`o-edit-outline flex flex-col gap-8 self-center scanlines
       ${WIDTH_CLASSES[width]}
    
    `}>

      {/* max-w-6xl gap-32 mx-auto */}
      {items.map((item, index) => {
          return (
            <section key={index} className="w-full">
              {item.__typename === "BlockHero" && (
                
                <BlockHero
                  headingLevel={index === 0 ? "h1" : "h2"}
                  // clip={content.items.length === 1 ? false : true}
                  tag={item.tag}
                  title={item.intro}
                  content={item.content}
                  image={item.image}
                  infoMessage={item.infoMessage}
                />
                
              )}
              {item.__typename === "BlockHeader" && (
               <ArticleWrapper>
                  <BlockHeader
                    data={item}
                  ></BlockHeader>
                </ArticleWrapper>
              )}
              {item.__typename === "BlockPreview" && (
                <ArticleWrapper>
                  <BlockPreviewGrid />
                </ArticleWrapper>
              )}
              {item.__typename === "BlockArticle" && (
                <ArticleWrapper>
                  <BlockArticle data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.__typename === "BlockArticles" && (
                  <BlockArticlesGrid
                    data={item}
                    tags={tags}
                  />
              )}
              {item.__typename === "BlockArticlesList" && (
                  <BlockArticlesList
                    data={item}
                    tags={tags}
                  />
              )}
              {item.__typename === "BlockImage" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockImg data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.__typename === "BlockHotspotImage" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockHotspotImg data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.__typename === "BlockImages" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockImages data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.__typename === "BlockQuote" && (
                //  <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockQuote data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.__typename === "BlockEmbed" && (
                <ArticleWrapper>
                  <BlockEmbed data={item} />
                </ArticleWrapper>
              )}
              {item.__typename === "BlockCode" && (
             
                 <ArticleWrapper>
                    <BlockCode data={item} />
                  </ArticleWrapper>
              )}
              {item.__typename === "BlockList" && (
                <div className="mx-auto max-w-screen-xl">
                  <ArticleWrapper>
                    <BlockList data={item} />
                  </ArticleWrapper>
                </div>
              )}
              {item.__typename === "BlockIntro" && (
                <div className="mx-auto max-w-screen-xl">
                  <ArticleWrapper>
                    <BlockIntro data={item} />
                  </ArticleWrapper>
                </div>
              )}
            </section>
          );
        })}
    </div>
  );
}
