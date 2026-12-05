import React from "react";
import { useThemeContext } from "../context/themeContext";
import { gridGapClasses } from "../../utils/theme";
import PostTileCs from "../tile/post-tile-cs";
import PostTileImg from "../tile/post-tile-img";
import PostTileRe from "../tile/post-tile-reone";
import PostTileMonks from "../tile/post-tile-monks";
import PostTileFunky from '../tile/post-tile-funky';
import type { ArticleListProps } from "./types";

/**
 * @component
 * @category grid
 * 
 * A gallery-style grid for showcasing visual content
 * Optimized for images and media with consistent aspect ratios
 * Features hover effects and smooth transitions
 * 
 * @param {Object} props - Component props
 * @param {Array} props.data - Array of items to display in the gallery
 * @param {string} [props.className] - Additional CSS classes
 * @param {Object} [props.style] - Inline styles
 * 
 * @example
 * <GridThings 
 *   items={[
 *     {
 *       title: "Digital Art Gallery",
 *       subtitle: "Contemporary digital artwork and installations",
 *       slug: "digital-art-gallery",
 *       color: "#7c2d12",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Digital art gallery"
 *       }
 *     },
 *     {
 *       title: "Product Design System",
 *       subtitle: "Comprehensive design tokens and components",
 *       slug: "product-design-system",
 *       color: "#1e40af",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Product design system"
 *       }
 *     },
 *     {
 *       title: "Gaming Platform UI",
 *       subtitle: "Interactive gaming interface and user experience",
 *       slug: "gaming-platform-ui",
 *       color: "#991b1b",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Gaming platform UI"
 *       }
 *     },
 *     {
 *       title: "SaaS Dashboard Design",
 *       subtitle: "Enterprise software interface and workflow",
 *       slug: "saas-dashboard-design",
 *       color: "#065f46",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "SaaS dashboard design"
 *       }
 *     },
 *     {
 *       title: "Non-Profit Campaign",
 *       subtitle: "Social impact website and donation platform",
 *       slug: "non-profit-campaign",
 *       color: "#7e22ce",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Non-profit campaign"
 *       }
 *     }
 *   ]}
 * />
 */
export default function GridThings({
   data,
   style = {},
   ...props
}: ArticleListProps) {
  const { currentTheme } = useThemeContext();
  const gapClass = gridGapClasses[currentTheme.data.gridGap as keyof typeof gridGapClasses] || 'gap-4';
  const themeData = currentTheme.data;
  
  const colClasses = [
    themeData.gridColumnsSm && `grid-cols-${themeData.gridColumnsSm}`,
    themeData.gridColumnsMd && `md:grid-cols-${themeData.gridColumnsMd}`,
    themeData.gridColumnsLg && `lg:grid-cols-${themeData.gridColumnsLg}`,
    themeData.gridColumnsXl && `xl:grid-cols-${themeData.gridColumnsXl}`
  ].filter(Boolean).join(' ');

  return (
    <div className="@container"
          style={{
            ...style
          }}
          {...props}
    >
      <div className={`${currentTheme.data.gridGallery === "gallery1" ? "grid-gallery" : "grid-gallery2"} ${gapClass} ${colClasses}`}>
        {data?.map((item, i) => (
            <div key={i} className="grid__item">
              {currentTheme.data.cardLayout === "formal" && (
                <PostTileCs post={item} />
              )}
              {currentTheme.data.cardLayout === "funky" && (
                <PostTileFunky post={item} />
              )}
              {currentTheme.data.cardLayout === "reone" && (
                <PostTileRe post={item} layout="col" />
              )}
              {currentTheme.data.cardLayout === "img" && (
                <PostTileImg post={item} />
              )}
              {currentTheme.data.cardLayout === "monks" && (
                <PostTileMonks post={item} />
              )}
            </div>
        ))}
      </div>
    </div>
  );
}
