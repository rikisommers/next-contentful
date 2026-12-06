import React from "react";
import { useThemeContext } from "../context/themeContext";
import { gridGapClasses } from "../../utils/theme";
import PostTileCs from "../tile/post-tile-cs";
import PostTileLg from "../tile/post-tile-funky";
import PostTileImg from "../tile/post-tile-img";
import PostTileRe from "../tile/post-tile-reone";
import PostTileMonks from "../tile/post-tile-monks";
import PostTileColabs from "../tile/post-tile-colabs";
import PostTileFormFun from "../tile/post-tile-formfun";
import classNames from 'classnames';
import type { ArticleListProps } from "./types";
import PostTileMount from "../tile/post-tile-mount";
import PostTileOnto from "../tile/post-tile-onto";
import PostTileOnto2 from "../tile/post-tile-onto2";
/**
 * @component
 * @category grid
 * 
 * A responsive basic grid component with container queries
 * Uses CSS container queries to adapt layout based on container width
 * Provides consistent spacing and alignment across different screen sizes
 * 
 * @param {Object} props - Component props
 * @param {Array} props.data - Array of items to display in the grid
 * @param {string} [props.className] - Additional CSS classes
 * @param {Object} [props.style] - Inline styles
 * 
 * @example
 * <GridBasic 
 *   data={[
 *     {
 *       title: "Interactive Web App",
 *       subtitle: "Modern React application with seamless user experience",
 *       slug: "interactive-web-app",
 *       color: "#6366f1",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Interactive web application"
 *       }
 *     },
 *     {
 *       title: "E-commerce Platform",
 *       subtitle: "Full-stack shopping experience with modern design",
 *       slug: "ecommerce-platform",
 *       color: "#f59e0b",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "E-commerce platform"
 *       }
 *     },
 *     {
 *       title: "Brand Identity System",
 *       subtitle: "Complete visual identity and brand guidelines",
 *       slug: "brand-identity-system",
 *       color: "#ec4899",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Brand identity system"
 *       }
 *     },
 *     {
 *       title: "Mobile App Design",
 *       subtitle: "Native iOS and Android application interface",
 *       slug: "mobile-app-design",
 *       color: "#10b981",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Mobile app design"
 *       }
 *     },
 *     {
 *       title: "Dashboard Analytics",
 *       subtitle: "Data visualization and business intelligence tool",
 *       slug: "dashboard-analytics",
 *       color: "#8b5cf6",
 *       img: {
 *         url: "https://images.ctfassets.net/4v0tb3n9jpvc/6VsWqYUjrhXErXIzbCbqdR/0693ad01ab5d19a8ff2c4acb6b47bd88/kula.png?w=1920&q=75",
 *         width: 800,
 *         height: 600,
 *         description: "Dashboard analytics"
 *       }
 *     }
 *   ]}
 * />
 */
type ColumnClasses = Record<string, string>;

export default function GridBasic({
  data: items = [],
}: ArticleListProps) {
  const { currentTheme } = useThemeContext();
  const gapClass = gridGapClasses[currentTheme.data.gridGap as keyof typeof gridGapClasses] || 'gap-4';
  const aspect = currentTheme.data.cardAspectRatio as string | undefined;


  const gridColsSm: ColumnClasses = {
    1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3',
    4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6',
  };

  const gridColsMd: ColumnClasses = {
    1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3',
    4: 'md:grid-cols-4', 5: 'md:grid-cols-5', 6: 'md:grid-cols-6',
  };

  const gridColsLg: ColumnClasses = {
    1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6',
  };

  const gridColsXl: ColumnClasses = {
    1: 'xl:grid-cols-1', 2: 'xl:grid-cols-2', 3: 'xl:grid-cols-3',
    4: 'xl:grid-cols-4', 5: 'xl:grid-cols-5', 6: 'xl:grid-cols-6',
  };

  const gridResponsive = classNames(
    'grid',
    gapClass,
    gridColsSm[String(currentTheme.data.gridColumnsSm)],
    gridColsMd[String(currentTheme.data.gridColumnsMd)],
    gridColsLg[String(currentTheme.data.gridColumnsLg)],
    gridColsXl[String(currentTheme.data.gridColumnsXl)],
  );

  return (
    <div className={gridResponsive}>
      {items.map((item, index) => {
        switch (currentTheme.data.cardLayout) {
          case 'colabs':
            return <PostTileColabs key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'formal':
            return <PostTileCs key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'funky':
            return <PostTileLg key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'reone':
            return <PostTileRe key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'monks':
            return <PostTileMonks key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'img':
            return <PostTileImg key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'formfun':
            return <PostTileFormFun key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'mount':
            return <PostTileMount key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'onto':
            return <PostTileOnto key={item.slug ?? index} post={item} aspect={aspect} />;
          case 'onto2':
            return <PostTileOnto2 key={item.slug ?? index} post={item} aspect={aspect} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
