import dynamic from "next/dynamic";
import React, { useState } from "react";
import { BlockTags } from "./block-tags";
// import { useMousePos } from "../mousePosContext"
import { useThemeContext } from "../context/themeContext";
import type { ArticleSummary, ArticlesBlock, BlockFields } from "../../lib/blocks/types";
const ListTextHover = dynamic(() => import("../articleList/list-text-hover"));
const ListTextImage = dynamic(() => import("../articleList/list-text-image"));
const ListText = dynamic(() => import("../articleList/list-text"));
const ArticlesListStack = dynamic(() => import("../articleList/articles-list-stack"));

/**
 * Articles list block that displays a collection of articles in various list layouts
 * with optional tag-based filtering. Supports text, text-hover, text-image, and
 * stacked list display modes driven by theme or data configuration.
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {Object} props.data - Articles block data (lib/blocks/types ArticlesBlock) for the articles list block
 * @param {string} [props.data.layout] - List layout type: "textList", "textHoverList", "textImageList", or "textImageListStack"
 * @param {boolean} [props.data.filter] - Whether to show the tag filter navigation
 * @param {Object[]} props.data.articles - Case studies to show (title, slug, tags, img, ...)
 * @param {string[]} [props.tags] - Array of unique tags extracted from all articles for the filter
 * @example
 * // Articles list with tag filtering enabled
 * <BlockArticlesList
 *   data={{
 *     layout: "textImageList",
 *     filter: true,
 *     articles: [
 *       { title: "Getting Started", tags: ["tutorial"] },
 *       { title: "Advanced Patterns", tags: ["tutorial", "advanced"] }
 *     ]
 *   }}
 *   tags={["tutorial", "advanced"]}
 * />
 * @example
 * // Simple text list without filtering
 * <BlockArticlesList
 *   data={{
 *     layout: "textList",
 *     filter: false,
 *     articles: [
 *       { title: "Blog Post One" },
 *       { title: "Blog Post Two" }
 *     ]
 *   }}
 * />
 */
export const BlockArticlesList = ({ data, tags }: { data: BlockFields<ArticlesBlock>; tags?: string[] }) => {
  // const { setVisible, setContent } = useMousePos();

  // const handleShowCursor = ({content}) => {
  //   setVisible(true);
  //   setContent(content); // Set content based on the article index or any other logic

  // };

  // const handleHideCursor = ({content}) => {
  //   setVisible(false);
  //   setContent(''); // Set content based on the article index or any other logic

  // };

  const { currentTheme } = useThemeContext();

  const posts = data.articles;
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const filteredPosts = selectedTag
    ? posts?.filter((post) => post.tags?.includes(selectedTag))
    : posts;

  const handleTagClick = (tag: string | null) => {
    setSelectedTag(tag);
  };

  const discoveredListType = data.layout ? data.layout : currentTheme?.data?.listType

  // Normalize and render grid component based on layout type
  const renderListComponent = (layoutType: unknown, postsData: ArticleSummary[] = []) => {
    // Normalize the layout type string to match enum values


    // Map normalized keys to components
    switch (layoutType) {
      case 'textList':
        return <ListText data={postsData} />;
      case 'textHoverList':
        return <ListTextHover data={postsData} />;
      case 'textImageList':
        return <ListTextImage data={postsData} />;
      case 'textImageListStack':
        return <ArticlesListStack data={postsData} />;
      default:
        return <ListTextImage data={postsData} />;
    }
  };

  return (
    <>
      {data.filter === true && !!tags?.length && (

        <header className="px-8 mb-4 flex flex-col gap-8">
          <BlockTags
            data={tags}
            selected={selectedTag}
            handleTagClick={handleTagClick}
          />

        </header>
      )}

      <div className={`flex flex-col gap-4 px-8 pb-10 w-full`}>
        {!!data.articles.length &&
          renderListComponent(discoveredListType, filteredPosts)
        }
      </div>

    </>
  );
};

export default BlockArticlesList;
