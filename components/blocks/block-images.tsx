import React from "react";
import Media from "../image/media";
import GridLayout from "../grid/basic";
import type { ImagesBlock, BlockFields } from "../../lib/blocks/types";
/**
 * Image gallery block that renders a collection of images in a grid layout
 * with blend effects and overlay captions.
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {Object} props.data - Images block data (lib/blocks/types ImagesBlock)
 * @param {Object[]} props.data.media - Images or videos
 * @param {string} [props.data.media[].title] - Image title used for alt text and caption
 * @param {string} [props.data.media[].url] - Image source URL
 * @example
 * // Image gallery with multiple images
 * <BlockImages
 *   data={{
 *     media: [
 *       { title: "Mountain view", url: "https://images.example.com/mountain.jpg" },
 *       { title: "Ocean sunset", url: "https://images.example.com/ocean.jpg" }
 *     ]
 *   }}
 * />
 * @example
 * // Single image gallery
 * <BlockImages
 *   data={{
 *     media: [
 *       { title: "Hero image", url: "https://images.example.com/hero.jpg" }
 *     ]
 *   }}
 * />
 */
export const BlockImages = ({ data }: { data: BlockFields<ImagesBlock> }) => {
  return (
    <figure>

      <GridLayout maxCols={data.maxCols ?? undefined}>
        {data.media.map((image) => {
            return (
              <figure className="overflow-hidden relative w-full h-full rounded-lg" key={image.url}>
                <Media asset={image} sizes="(max-width: 768px) 100vw, 50vw" />
                {image.title && (
                  <figcaption className="flex absolute right-4 bottom-4 flex-col gap-4 max-w-[200px] bg-[var(--background-color)]/40  rounded-lg shadow-2xl p-4">
                    <p className="text-[var(--text-color)] text-xs">{image.title}</p>
                  </figcaption>
                )}
              </figure>
            );
          })}
      </GridLayout>
    </figure>
  );
};

export default BlockImages;
