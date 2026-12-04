import Image from "next/image";
import type { CSSProperties } from "react";
import { useThemeContext } from "../context/themeContext";
import { contentfulLoader } from "./contentful-loader";
import type { ContentfulImageProps } from "./contentful-image";

const DEFAULT_SIZES = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw";

/** Greyscale image that blends with the page using the theme's blend mode. */
const BlendImage = ({ alt = "", className = "", ...props }: ContentfulImageProps) => {
  const { currentTheme } = useThemeContext();

  return (
    <Image
      loader={contentfulLoader}
      sizes={DEFAULT_SIZES}
      width={400}
      height={200}
      alt={alt}
      style={{ mixBlendMode: currentTheme.data.imageMixBlendMode as CSSProperties["mixBlendMode"] }}
      {...props}
      // Always fill the parent; callers can add classes but not remove these.
      className={`object-cover w-full h-full greyscale ${className}`.trim()}
    />
  );
};

export default BlendImage;
