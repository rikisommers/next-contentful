import Media from "../image/media";
import React from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { useRichTextOptions } from "../rich-text/rich-text";
import { useThemeContext } from "../context/themeContext";
import type { ArticleBlock, Media as MediaAsset, BlockFields } from "../../lib/blocks/types";

/**
 * Article block component that renders rich text content with optional images
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {Object} props.data - Article block data (lib/blocks/types ArticleBlock)
 * @param {string} [props.data.title] - Article section title displayed as a subheading
 * @param {Object} [props.data.body] - Rich text document (Contentful rich-text JSON)
 * @param {string} [props.data.text] - Plain-text body (older entries)
 * @param {Array<Object>} [props.data.media] - Images or videos shown below the text
 * @example
 * // Article with rich text content
 * <BlockArticle
 *   data={{
 *     title: "Design Process",
 *     body: richTextDocument,
 *   }}
 * />
 * @example
 * // Article with plain text and images
 * <BlockArticle
 *   data={{
 *     title: "Gallery",
 *     text: "A collection of project screenshots.",
 *     media: [
 *       { url: "https://images.ctfassets.net/photo1.jpg", title: "Screenshot 1" },
 *       { url: "https://images.ctfassets.net/photo2.jpg", title: "Screenshot 2" },
 *     ],
 *   }}
 * />
 */
export const BlockArticle = ({ data }: { data: BlockFields<ArticleBlock> }) => {

  const { currentTheme } = useThemeContext();
  const richTextOptions = useRichTextOptions();

  const getContentClass = (height: unknown) => {
    switch (height) {
      case "center":
        return "mx-auto max-w-prose";
      case "left":
        return "max-w-prose";
        case "split":
          return "w-full grid grid-cols-2";
      default:
        return "mx-auto max-w-prose";
    }
  };


  return (

    <article className={`${getContentClass(currentTheme.data.bodyTextAlign)} richtext`} id={data.title}>
 

        
        {data.title && 
        <h2 className="mb-4 text-sm font-normal" style={{color: 'var(--subtext-color)'}}>{data.title}</h2>
        }
        {data.text && (
          <p className={`mb-8 text-base ${currentTheme.data.bodyTextIndent ? "indent-12" : ""}`} 
          style={{color: 'var(--subtext-color)',}}>{data.text}</p>
        )}

        {data.body && (
          <div style={{color:'var(--text-color)'}} className={`leading-normal text-balance ${currentTheme.data.bodyTextIndent ? "[&>p:first-of-type]:indent-12" : ""}`}>
            {documentToReactComponents(
              data.body,
              richTextOptions
            )} 
          </div>
        )}
        {(data.media ?? []).map((img: MediaAsset) => {
            return (
              <Media key={img.url} asset={img} sizes="(max-width: 768px) 100vw, 66vw" />
            );
          })}
    </article>
  
  );
};

export default BlockArticle;
