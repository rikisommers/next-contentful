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
import type { BlockData } from "../../lib/blocks/types";
import { blockSections } from "../../lib/blocks/sections";

// Heavy, rarely-used blocks (Prism, generated component previews) load in their own chunks.
const BlockCode = dynamic(() => import("../blocks/block-code"));
const BlockPreviewGrid = dynamic(() =>
  import("../blocks/block_preview_grid").then((m) => m.BlockPreviewGrid)
);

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
  /** Plain block data (lib/blocks/types). Contentful blocks go through `blocksFromContentful` first. */
  blocks: BlockData[];
  tags?: string[];
  /** Heading level of a hero in first place. Use "h2" when the blocks sit inside another page (previews). */
  firstHeading?: "h1" | "h2";
  /** Put anchor ids on the blocks that start a section (default true). Off for blocks added after the content. */
  anchors?: boolean;
}

/**
 * Renders a list of blocks.
 * @param {Object} props
 * @param {BlockData[]} props.blocks - The blocks to render, in order
 * @param {string[]} [props.tags] - Case study tags, for blocks that filter by tag
 * @param {"h1"|"h2"} [props.firstHeading] - Heading level of a hero in first place (default "h1")
 * @param {boolean} [props.anchors] - Anchor ids on the blocks that start a section (default true)
 */
export default function PostBody({ blocks, tags, firstHeading = "h1", anchors = true }: PostBodyProps) {
  const { currentTheme } = useThemeContext();
  // Tailwind v4 max-width classes, defaulting to 'medium'
  const width = String(currentTheme.data.pageWidth || "medium");
  // Anchors for the section nav (and links to a section), on the blocks that start one.
  const sections = anchors ? blockSections(blocks) : [];

  return (
    <div className={`o-edit-outline flex flex-col gap-8 self-center scanlines
       ${WIDTH_CLASSES[width]}
    
    `}>

      {/* max-w-6xl gap-32 mx-auto */}
      {blocks.map((item, index) => {
          return (
            <section key={index} id={sections[index]?.id} className={`w-full ${sections[index] ? "scroll-mt-24" : ""}`}>
              {item.type === "hero" && (
                
                <BlockHero
                  headingLevel={index === 0 ? firstHeading : "h2"}
                  // clip={content.items.length === 1 ? false : true}
                  tag={item.tag}
                  title={item.title}
                  content={item.content}
                  image={item.image}
                  infoMessage={item.infoMessage}
                />
                
              )}
              {item.type === "header" && (
               <ArticleWrapper>
                  <BlockHeader
                    data={item}
                  ></BlockHeader>
                </ArticleWrapper>
              )}
              {item.type === "preview" && (
                <ArticleWrapper>
                  <BlockPreviewGrid />
                </ArticleWrapper>
              )}
              {item.type === "article" && (
                <ArticleWrapper>
                  <BlockArticle data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.type === "articles" && item.display === "grid" && (
                  <BlockArticlesGrid
                    data={item}
                    tags={tags}
                  />
              )}
              {item.type === "articles" && item.display === "list" && (
                  <BlockArticlesList
                    data={item}
                    tags={tags}
                  />
              )}
              {item.type === "image" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockImg data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.type === "hotspotImage" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockHotspotImg data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.type === "images" && (
                // <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockImages data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.type === "quote" && (
                //  <AnimatedElement type={AnimStyleEl.FADEIN}>
                <ArticleWrapper>
                  <BlockQuote data={item} />
                </ArticleWrapper>
                // </AnimatedElement>
              )}
              {item.type === "embed" && (
                <ArticleWrapper>
                  <BlockEmbed data={item} />
                </ArticleWrapper>
              )}
              {item.type === "code" && (
             
                 <ArticleWrapper>
                    <BlockCode data={item} />
                  </ArticleWrapper>
              )}
              {item.type === "list" && (
                <div className="mx-auto max-w-screen-xl">
                  <ArticleWrapper>
                    <BlockList data={item} />
                  </ArticleWrapper>
                </div>
              )}
              {item.type === "intro" && (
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
