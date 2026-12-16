import React from "react";
import PostBody from "../components/post/post-body";
import BlockFooter from "../components/blocks/block-footer";
import { ClipContainer } from "../components/motion/clippath-container";
import BackgroundGrad from "./background/background-grad";
import TextureContainer from "./background/texture-container";
import type { ContentfulEntry } from "../lib/contentful/api";
import { blocksFromContentful } from "../lib/blocks/from-contentful";
import SplitView from "./split-view";

interface LandingPageProps {
  data: ContentfulEntry | null;
  footerData?: ContentfulEntry | null;
  tags?: string[];
}

/**
 * A landing page's blocks and footer.
 * @param {Object} props
 * @param {Object} props.data - The landing page entry
 * @param {Object | null} [props.footerData] - The footer entry
 * @param {string[]} [props.tags] - Case study tags, for blocks that filter by tag
 */
export default function LandingPage({ data, footerData, tags }: LandingPageProps) {

  return (
      <TextureContainer>
        {/* On extra-large screens, case studies opened from the page's grids show beside them. */}
        <SplitView>
          <ClipContainer background={<BackgroundGrad/>}>
              {data?.csblocksCollection?.items && (
                <PostBody blocks={blocksFromContentful(data.csblocksCollection)} tags={tags} />
              )}
          </ClipContainer>

          {footerData && <BlockFooter data={footerData} />}
        </SplitView>
      </TextureContainer>
   
  );
}
