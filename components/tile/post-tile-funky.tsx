import React from "react";
import BlendImage from "../image/blend-image";
import Link from "next/link";
import { useRouteAudio } from "../audio/audio-trigger";
import type { PostTileProps } from "./types";
import { hoverTransition, settleOnHover, slideInOnHover } from "./tile-motion";

/**
 * @component
 * @description A larger post tile with more prominent image and text.
 * @category tiles
 * @param {object} post - The post data object.
 * @param {string} post.title - The title of the post.
 * @param {string} post.subtitle - The subtitle of the post.
 * @param {string} post.slug - The slug for the post URL.
 * @param {string} post.client - The client name for the project.
 * @param {array} post.tags - An array of tags for the post.
 * @param {object} post.img - The image object for the post.
 * @param {string} [aspect] - The aspect ratio of the tile (e.g., 'square', '16/9').
 * @example
 * // Large Post Tile
 * <PostTileFunky
 *   post={{
 *     title: "Project Title",
 *     subtitle: "A brief description of the project",
 *     slug: "project-slug",
 *     client: "Client Name",
 *     tags: ["Web Design", "Development"],
 *     img: {
 *       url: "https://example.com/image.jpg",
 *       width: 800,
 *       height: 600,
 *       description: "Project cover image"
 *     }
 *   }}
 *   aspect="16:9"
 * />
 * @exports PostTileFunky
 */
export default function PostTileFunky({
  post = { title: "", subtitle: "", slug: "" },
  aspect,
  "data-audio-click": clickSound,
  "data-audio-hover": hoverSound,
  ...props
}: PostTileProps) {
  const audioProps = useRouteAudio({ clickSound, hoverSound });

  if (!post) return null;

  return (
    <Link
      href={`/articles/${post.slug}`}
      style={{ backgroundColor: "var(--surface3)" }}
      className={`relative flex flex-col w-full h-full overflow-hidden rounded-2xl group ${aspect ? `aspect-${aspect}` : ""}`}
      onMouseEnter={audioProps.onMouseEnter}
      onClick={audioProps.onClick}
      {...props}
    >
      <div
        className="flex absolute top-3 left-3 flex-col gap-4"
        style={{ color: "var(--text-color-inv)", backgroundColor: post.color || "var(--accent)" }}
      ></div>

      <div className="flex absolute top-4 right-4 gap-2 justify-end">
        <div
          className={`z-10 px-4 py-2 text-sm rounded-full ${hoverTransition} ${slideInOnHover}`}
          style={{ color: "var(--text-color)", backgroundColor: "var(--background-color)" }}
        >
          Open Link
        </div>

        <div
          className={`flex z-10 items-center px-2 py-1 text-sm rounded-full ${hoverTransition} ${settleOnHover}`}
          style={{ color: "var(--text-color)", backgroundColor: "var(--background-color)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small icon; next/image has nothing to optimise */}
          <img src="/arrow_forward.svg" alt="" aria-hidden="true" width={20} height={20} className="z-10 w-5 h-5" style={{ color: "var(--accent-pri)" }} />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 flex flex-col w-full h-[33%] p-4 items-start" style={{ color: "var(--text-color-inv)" }}>
        <h2 className="text-lg" style={{ color: "var(--text-color)" }}>
          {post.title}
        </h2>
        <h3 className="text-sm" style={{ color: "var(--subtext-color)" }}>
          {post.subtitle}
        </h3>
      </div>
      {post.img && (
        // On hover the image lifts and is cropped to the top two thirds, uncovering the text.
        <div
          className={`w-full h-full ${hoverTransition} [clip-path:inset(0_0_0_0_round_1rem)] group-hover:[clip-path:inset(0_0_33%_0_round_1rem)] group-focus-visible:[clip-path:inset(0_0_33%_0_round_1rem)]`}
        >
          <div className={`w-full h-full ${hoverTransition} ${settleOnHover} group-hover:-translate-y-[15%] group-focus-visible:-translate-y-[15%]`}>
            <BlendImage alt={`Cover Image for ${post.title}`} src={post.img.url} />
          </div>
        </div>
      )}
    </Link>
  );
}
