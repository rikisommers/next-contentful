import Link from "next/link";
import type { ReactNode } from "react";
import Layout from "../layout";
import ScrollContainer from "../utils/scroll-container";
import TextureContainer from "../background/texture-container";
import BackgroundGrad from "../background/background-grad";
import { ClipContainer } from "../motion/clippath-container";
import PostBody from "../post/post-body";
import BlockFooter from "../blocks/block-footer";
import type { BlockData } from "../../lib/blocks/types";
import type { ContentfulEntry } from "../../lib/contentful/api";

interface TagPageShellProps {
  /** Rendered with PostBody; the first block should be a hero (it provides the h1). */
  blocks: BlockData[];
  footerData: ContentfulEntry | null;
  children?: ReactNode;
  head: ReactNode;
}

/** Layout shared by /tags and /tags/<slug>: blocks, then extra content, then the footer. */
export function TagPageShell({ blocks, footerData, children, head }: TagPageShellProps) {
  return (
    <Layout>
      {head}
      <ScrollContainer>
        <TextureContainer>
          <ClipContainer background={<BackgroundGrad />}>
            <PostBody blocks={blocks} />
            {children}
          </ClipContainer>
          {footerData && <BlockFooter data={footerData} />}
        </TextureContainer>
      </ScrollContainer>
    </Layout>
  );
}

export interface TagLink {
  tag: string;
  slug: string;
  count?: number;
}

/** A wrapping row of links to tag pages. */
export function TagLinks({ tags, label }: { tags: TagLink[]; label: string }) {
  if (!tags.length) return null;
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2 p-0 m-0 list-none">
        {tags.map(({ tag, slug, count }) => (
          <li key={slug}>
            <Link
              href={`/tags/${slug}`}
              className="inline-flex gap-2 items-center px-3 py-2 text-sm rounded-md border border-[var(--subtext-color)]/30 text-[var(--text-color)] hover:border-[var(--accent-pri)] focus-visible:outline-2 focus-visible:outline-[var(--accent-pri)]"
            >
              {tag}
              {count !== undefined && <span className="text-xs text-[var(--subtext-color)]">{count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
