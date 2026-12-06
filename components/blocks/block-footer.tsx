import dynamic from "next/dynamic";
import React from "react";
import { useThemeContext } from "../context/themeContext";

const FooterDefault = dynamic(() => import("../footer/footer-default"));
const FooterFormat = dynamic(() => import("../footer/footer-format"));
const FooterOnto = dynamic(() => import("../footer/footer-ondo"));
import { useMenuContext } from "../context/menuContext";
import { pagePathFromSlug } from "../utils/links";
import type { BlockFooterData } from "../../lib/contentful/types";

const FALLBACK_PAGES = [
  { id: "home", title: "Home", url: "/" },
  { id: "work", title: "Work", url: "/work" },
  { id: "blog", title: "Blog", url: "/blog" },
  { id: "about", title: "About", url: "/bio" },
];

/**
 * Footer block component that renders different footer layouts based on type.
 * Supports multiple footer variants: textList, format, and onto
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {Object} props.data - Contentful footer entry data
 * @param {string} [props.data.type] - Footer layout type ("textList", "format", "onto"). Falls back to theme footerTheme
 * @param {string} [props.data.title] - Footer title or heading
 * @param {string} [props.data.content] - Footer body content text
 * @param {Object} [props.data.socialCollection] - Collection of social media links
 * @param {Array<Object>} props.data.socialCollection.items - Array of social link objects
 * @example
 * // Default text list footer
 * <BlockFooter
 *   data={{
 *     type: "textList",
 *     title: "Get in Touch",
 *     content: "Feel free to reach out for collaborations.",
 *     socialCollection: {
 *       items: [
 *         { title: "Twitter", url: "https://twitter.com/example" },
 *         { title: "GitHub", url: "https://github.com/example" },
 *       ],
 *     },
 *   }}
 * />
 * @example
 * // Format-style footer with minimal data
 * <BlockFooter
 *   data={{
 *     type: "format",
 *     title: "Studio Name",
 *     content: "Copyright 2025. All rights reserved.",
 *   }}
 * />
 */
export default function BlockFooter({ data }: { data: BlockFooterData }) {

  const { currentTheme } = useThemeContext();
  const { menuData } = useMenuContext();

  const discoveredFooterType = data.type ? data.type : currentTheme?.data?.footerTheme

  // Normalize and render grid component based on layout type
  const renderFooterComponent = (footerType: unknown, data: BlockFooterData) => {

    // Map normalized keys to components
    switch (footerType) {
      case 'textList':
        return <FooterDefault data={data} pages={pages}/>;
      case 'format':
        return <FooterFormat data={data} pages={pages}/>;
      case 'onto':
        return <FooterOnto data={data} />;
      default:
        return <FooterDefault data={data} pages={pages}/>;
    }
  };


  // Footer page links mirror the CMS navigation menu; the static list is only a fallback.
  const pages = menuData?.length
    ? menuData.map((item) => ({ id: item.slug, title: item.title, url: pagePathFromSlug(item.slug) }))
    : FALLBACK_PAGES;

  return renderFooterComponent(discoveredFooterType, data);

}
