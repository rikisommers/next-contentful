import Image from "next/image";
import { ViewTransition } from "react";
import BlockIntro from "../../../components/blocks/block-intro";
import BlockEmbed from "../../../components/blocks/block-embed";
import { blocksFromContentful } from "../../../lib/blocks/from-contentful";
import type { BlockData, Media } from "../../../lib/blocks/types";
import { PostBody, ThemeWidth } from "./client";

/** The name the work card's image and the case study's cover share, so one morphs into the other. */
export const coverTransition = (slug: string) => `cover-${slug}`;

/** A raster image next/image can take (not a video or an SVG). */
export const isPhoto = (m?: Media): m is Media =>
  !!m && !m.contentType?.startsWith("video/") && m.contentType !== "image/svg+xml";

/** Blocks with no client code render here, on the server; the rest go to PostBody as islands. */
const SERVER_BLOCKS = new Set<BlockData["type"]>(["intro", "embed"]);

function ServerBlock({ block }: { block: BlockData }) {
  const { type, ...data } = block;
  return (
    <section className="w-full">
      <div className="px-8 pb-12 mx-auto">
        {type === "intro" && <BlockIntro data={data as never} />}
        {type === "embed" && <BlockEmbed data={data as never} />}
      </div>
    </section>
  );
}

/** Runs of consecutive client blocks, so each run is one PostBody island. */
function group(blocks: BlockData[]): { server: boolean; blocks: BlockData[] }[] {
  const runs: { server: boolean; blocks: BlockData[] }[] = [];
  for (const block of blocks) {
    const server = SERVER_BLOCKS.has(block.type);
    const last = runs.at(-1);
    if (last && last.server === server && !server) last.blocks.push(block);
    else runs.push({ server, blocks: [block] });
  }
  return runs;
}

/**
 * A case study as a server component: its cover (the morph target), then its blocks. The same
 * view renders as a full page and inside the modal over the work grid.
 */
export function CaseStudyView({ slug, title, cover, csblocks, inModal = false }: {
  slug: string;
  title?: string;
  cover?: Media;
  csblocks: unknown;
  inModal?: boolean;
}) {
  const blocks = blocksFromContentful(csblocks);
  const hasHero = blocks.some((b) => b.type === "hero");
  const Heading = inModal ? "h2" : "h1";
  return (
    <article className="flex flex-col gap-8">
      {isPhoto(cover) && (
        <ViewTransition name={coverTransition(slug)} share="morph" default="none">
          <Image
            src={cover.url}
            alt={cover.description ?? ""}
            width={cover.width ?? 1600}
            height={cover.height ?? 900}
            sizes="(min-width: 1200px) 1200px, 100vw"
            priority={!inModal}
            className="object-cover w-full max-h-[70vh] rounded-lg"
          />
        </ViewTransition>
      )}
      {!hasHero && title && <Heading className="px-8 text-4xl">{title}</Heading>}
      <ThemeWidth>
        {group(blocks).map((run, i) =>
          run.server ? (
            <ServerBlock key={i} block={run.blocks[0]} />
          ) : (
            <PostBody key={i} blocks={run.blocks} firstHeading={i === 0 && !inModal ? "h1" : "h2"} />
          ),
        )}
      </ThemeWidth>
    </article>
  );
}
