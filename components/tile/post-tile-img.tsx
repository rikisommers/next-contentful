import React from "react";
import BlendImage from "../image/blend-image";
import Link from "next/link";
import type { PostTileProps } from "./types";
import { riseOnHover } from "./tile-motion";

/**
 * @component
 * @description A post tile with animated image reveal on hover.
 * @category tiles
 * @param {object} post - The post data object.
 * @param {string} post.title - The title of the post.
 * @param {string} post.subtitle - The subtitle of the post.
 * @param {string} post.slug - The slug for the post URL.
 * @param {string} post.color - The accent color for the tile.
 * @param {object} post.img - The image object for the post.
 * @param {string} [aspect] - The aspect ratio of the tile (e.g., 'square', '16/9').
 * @example
 * // Image Post Tile
 * <PostTileImg 
 *   post={{
 *     title: "Project Title",
 *     subtitle: "A brief description of the project",
 *     slug: "project-slug",
 *     color: "var(--accent)",
 *     img: {
 *       url: "https://example.com/image.jpg",
 *       width: 800,
 *       height: 600,
 *       description: "Project cover image"
 *     }
 *   }}
 *   aspect="16:9"
 * />
 * @exports PostTileImg
 */
export default function PostTileImg({ post, aspect }: PostTileProps) {
  return (
    <Link
      href={`${post?.slug ? `/articles/${post.slug}` : "/"}`}
      className={`relative flex flex-col w-full h-full overflow-hidden rounded-2xl group ${aspect ? `aspect-${aspect}` : ""}`}
      style={{ backgroundColor: "var(--surface3)" }}
    >
      {/* The title and subtitle rise from below on hover (0.33s, ease-out-expo). */}
      <div className={`flex absolute bottom-0 left-0 z-10 flex-col gap-2 items-start p-4 w-full transition-[translate] duration-[330ms] ease-[var(--ease-out-expo)] ${riseOnHover}`}>
        <div className="flex gap-2">
          <h2 className="px-4 py-2 text-sm font-semibold rounded-lg" style={{ color: "var(--text-color)", backgroundColor: "var(--background-color)" }}>
            {post?.title}
          </h2>
        </div>

        <h3 className="px-4 py-2 text-sm font-normal leading-tight rounded-lg" style={{ color: "var(--text-color)", backgroundColor: "var(--background-color)" }}>
          {post?.subtitle}
        </h3>
      </div>
      {post?.img && (
        <div className="w-full h-full">
          <div className="relative z-[1] w-full h-full bg-[var(--accent-sec)]">
            <BlendImage alt={`Cover Image for ${post.title}`} src={post.img.url} />
          </div>
        </div>
      )}
    </Link>
  );
}
