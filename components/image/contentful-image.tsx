import Image, { type ImageProps } from "next/image";
import { contentfulLoader } from "./contentful-loader";

const DEFAULT_SIZES = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw";

export type ContentfulImageProps = Omit<ImageProps, "alt"> & { alt?: string };

/**
 * Contentful image with responsive sizes, WebP and lazy loading.
 * Pass `priority` for the above-the-fold image (disables lazy loading).
 * @component
 * @category image
 */
const ContentfulImage = ({ alt = "", priority = false, className = "", ...props }: ContentfulImageProps) => (
  <Image
    loader={contentfulLoader}
    sizes={DEFAULT_SIZES}
    width={400}
    height={200}
    alt={alt}
    priority={priority}
    {...props}
    // Always fill the parent; callers can add classes but not remove these.
    className={`w-full h-full object-cover ${className}`.trim()}
  />
);

export default ContentfulImage;
