import React from "react";
import BlendImage from "../image/blend-image";
import Link from "next/link";
import { useRouteAudio } from "../audio/audio-trigger";
import type { PostTileProps } from "./types";
import { hoverTransition, settleOnHover, slideInOnHover } from "./tile-motion";

/**
 * @component
 * @description A post tile optimized for case studies with client information.
 * @category tiles
 * @param {object} post - The post data object.
 * @param {string} post.title - The title of the post.
 * @param {string} post.subtitle - The subtitle of the post.
 * @param {string} post.slug - The slug for the post URL.
 * @param {string} post.client - The client name for the project.
 * @param {string} post.date - The date of the project.
 * @param {array} post.tags - An array of tags for the post.
 * @param {object} post.img - The image object for the post.
 * @param {string} [aspect] - The aspect ratio of the tile (e.g., 'square', '16/9').
 * @example
 * // Case Study Post Tile
 * <PostTileCs 
 *   post={{
 *     title: "Project Title",
 *     subtitle: "A brief description of the project",
 *     slug: "project-slug",
 *     client: "Client Name",
 *     date: "January 2023",
 *     tags: ["Web Design", "Development"],
 *     img: {
 *       url: "https://example.com/image.jpg",
 *       width: 800,
 *       height: 600,
 *       description: "Project cover image"
 *     }
 *   }}
 *   aspect="4:3"
 * />
 * @exports PostTileCs
 */
export default function PostTileCs({
  post = { title: "", subtitle: "", slug: "" },
  aspect,
  "data-audio-click": clickSound,
  "data-audio-hover": hoverSound,
}: PostTileProps) {
  const audioProps = useRouteAudio({ clickSound, hoverSound });

  if (!post) return null;

  return (
    <Link
      scroll={false}
      data-name="show-cursor"
      href={`/articles/${post.slug}`}
      style={{ color: "var(--surface3)" }}
      onMouseEnter={audioProps.onMouseEnter}
      className={`relative flex flex-col w-full h-full overflow-hidden rounded-lg tile group ${aspect ? `aspect-${aspect}` : ""}`}
    >
      {post.img && (
        <div className="flex overflow-hidden relative flex-col flex-grow rounded-lg">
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

          {post.tags && (
            <div className="flex absolute bottom-4 left-4 z-10 gap-1">
              {post.tags.slice(0, 2).map((tag, index) => (
                <div key={index} className="px-1.5 py-0.5 text-xs capitalize rounded-md bg-[var(--accent-image-bg)] text-[var(--text-color-inv)]">
                  {tag}
                </div>
              ))}
            </div>
          )}

          <BlendImage className="w-full h-full" alt={`Cover Image for ${post.title}`} src={post.img.url} />
        </div>
      )}
      <div className="flex justify-between items-start py-3 w-full">
        <div className="flex flex-col gap-2">
          <h3 className="font-mono text-xl font-medium" style={{ color: "var(--text-color)" }}>
            {post.title}
          </h3>
        </div>
      </div>
    </Link>
  );
}
