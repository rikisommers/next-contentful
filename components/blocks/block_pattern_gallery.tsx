"use client"

import React from "react"
import { BlockPreview } from "./block_preview"
import PostBody from "../post/post-body"
import { PAGE_TYPES, PATTERNS, pageTypeBlocks } from "../../lib/blocks/patterns"
import type { BlockData } from "../../lib/blocks/types"

/** Block data as JSON, without the long placeholder image URLs. */
const blocksJson = (blocks: BlockData[]) =>
  JSON.stringify(blocks, (key, value) => (key === "url" && typeof value === "string" && value.startsWith("data:") ? "(placeholder)" : value), 2)

const SectionTitle = ({ title, description }: { title: string; description: string }) => (
  <div className="mx-16">
    <h2 className="mb-2 text-3xl font-bold capitalize">{title}</h2>
    <p className="text-gray-600 dark:text-gray-400">{description}</p>
  </div>
)

/** Page types (scenarios such as portfolio, blog, shop) and the patterns they are built from. */
export const PatternGallery = () => (
  <>
      {/* Page types: scenarios (portfolio, blog, shop) built from patterns */}
      <div className="space-y-6">
        <SectionTitle title="Page types" description="Whole pages for different scenarios, built from the patterns below (lib/blocks/patterns.ts)." />
        <div className="grid grid-cols-1 gap-6 mx-16">
          {PAGE_TYPES.map((pageType) => (
            <BlockPreview
              key={pageType.id}
              title={pageType.title}
              description={[pageType.summary, `Sections: ${pageType.sections.join(", ")}.`, pageType.gaps?.length ? `Missing: ${pageType.gaps.join("; ")}.` : ""].filter(Boolean).join(" ")}
              component={<PostBody blocks={pageTypeBlocks(pageType)} firstHeading="h2" />}
              code={blocksJson(pageTypeBlocks(pageType))}
              language="json"
            />
          ))}
        </div>
      </div>

      {/* Patterns: reusable block sequences */}
      <div className="space-y-6">
        <SectionTitle title="Patterns" description="Reusable sections. The sample copy says what to write in each block." />
        <div className="grid grid-cols-1 gap-6 mx-16">
          {PATTERNS.map((pattern) => (
            <BlockPreview
              key={pattern.id}
              title={pattern.title}
              description={`${pattern.summary} For ${pattern.audience === "both" ? "portfolio and blog" : pattern.audience}.`}
              component={<PostBody blocks={pattern.blocks} firstHeading="h2" />}
              code={blocksJson(pattern.blocks)}
              language="json"
            />
          ))}
        </div>
      </div>
  </>
)
