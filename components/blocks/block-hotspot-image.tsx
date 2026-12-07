import React from "react";
import ContentfulImage from "../image/contentful-image";
import Popover from "../base/popover";
import type { HotspotImageBlock, BlockFields } from "../../lib/blocks/types";
const dot = <span className="block w-4 h-4 rounded-full bg-[var(--accent-pri)] ring-2 ring-[var(--surface1)]" aria-hidden="true" />;

export const BlockHotspotImg = ({ data }: { data?: BlockFields<HotspotImageBlock> | null }) => {
  return (
    <figure className="relative">
      {data && (
        <>
          {data.hotspots.map((item, index) => {
              return (
                <div
                  key={index}
                  className="hotspot"
                  style={{
                    top: `${item.y}%`,
                    left: `${item.x}%`,
                    width: `${item.width}%`,
                    height: `${item.height}%`,
                  }}
                >
                  {item.name ? (
                    <Popover hover label={item.name} trigger={dot}>
                      {item.name}
                    </Popover>
                  ) : (
                    dot
                  )}
                </div>
              );
            })}
          {data.imageUrl && (
            <ContentfulImage
              width={1920}
              height={1280}
              sizes="(max-width: 768px) 100vw,
                (max-width: 1200px) 50vw,
                33vw"
              alt={`Cover Image for ${data.title}`}
              src={data.imageUrl}
            />
          )}
        </>
      )}
    </figure>
  );
};

export default BlockHotspotImg;
