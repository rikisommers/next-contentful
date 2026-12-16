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

/**
 * Where an aside (the section nav) sits, per page width: just outside the content column when the
 * screen has room beside it, else in a gutter the column gives up on that side. Wide screens only.
 * The column is the aside's containing block, so a sticky aside stays beside the blocks.
 */
const ASIDE_LAYOUT: Record<string, { right: string; left: string; padRight: string; padLeft: string }> = {
  // Room beside 768px and 1024px columns on every xl screen (1280px and up).
  small: { right: "-right-20", left: "-left-20", padRight: "", padLeft: "" },
  medium: { right: "-right-20", left: "-left-20", padRight: "", padLeft: "" },
  // A 1280px column has room beside it from 1440px; below that it keeps a gutter.
  large: {
    right: "right-4 min-[1440px]:-right-20",
    left: "left-4 min-[1440px]:-left-20",
    padRight: "xl:max-[1439px]:pr-24",
    padLeft: "xl:max-[1439px]:pl-24",
  },
  fluid: { right: "right-4", left: "left-4", padRight: "xl:pr-24", padLeft: "xl:pl-24" },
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
  /** Shown beside the blocks on wide screens, sticky (the section nav). */
  aside?: ReactNode;
  /** The side the aside sits on (default right). */
  asideSide?: "left" | "right";
}

/**
 * Renders a list of blocks.
 * @param {Object} props
 * @param {BlockData[]} props.blocks - The blocks to render, in order
 * @param {string[]} [props.tags] - Case study tags, for blocks that filter by tag
 * @param {"h1"|"h2"} [props.firstHeading] - Heading level of a hero in first place (default "h1")
 * @param {boolean} [props.anchors] - Anchor ids on the blocks that start a section (default true)
 * @param {ReactNode} [props.aside] - Shown beside the blocks on wide screens, sticky (the section nav)
 * @param {"left"|"right"} [props.asideSide] - The side the aside sits on (default right)
 */
export default function PostBody({ blocks, tags, firstHeading = "h1", anchors = true, aside, asideSide = "right" }: PostBodyProps) {
  const { currentTheme } = useThemeContext();
  // Tailwind v4 max-width classes, defaulting to 'medium'
  const width = String(currentTheme.data.pageWidth || "medium");
  // Anchors for the section nav (and links to a section), on the blocks that start one.
  const sections = anchors ? blockSections(blocks) : [];

  const asideLayout = aside ? ASIDE_LAYOUT[width] ?? ASIDE_LAYOUT.medium : null;
  const asidePad = asideLayout ? (asideSide === "left" ? asideLayout.padLeft : asideLayout.padRight) : "";

  const column = (
    <div className={`o-edit-outline flex flex-col gap-8 self-center scanlines
       ${asideLayout ? "w-full" : WIDTH_CLASSES[width]}
    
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

  if (!asideLayout) return column;
  // The column clips its overflow (scanlines), which would hide the aside and stop it sticking, so the
  // aside sits on a wrapper that takes the column's width instead.
  return (
    <div className={`relative self-center ${WIDTH_CLASSES[width]} ${asidePad}`}>
      <div className={`hidden xl:block absolute inset-y-0 z-40 ${asideSide === "left" ? asideLayout.left : asideLayout.right}`}>
        <div className="sticky top-1/2 -translate-y-1/2">{aside}</div>
      </div>
      {column}
    </div>
  );
}
