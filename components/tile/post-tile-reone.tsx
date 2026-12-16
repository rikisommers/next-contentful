"use client"

import React, { useEffect } from "react";
import BlendImage from "../image/blend-image";
import Link from "next/link";
import { useRouteAudio } from "../audio/audio-trigger";
import type { PostTileProps } from "./types";

/**
 * @component
 * @description A post tile with Reone-specific styling and layout.
 * @category tiles
 * @param {object} post - The post data object.
 * @param {string} post.title - The title of the post.
 * @param {string} post.subtitle - The subtitle of the post.
 * @param {string} post.slug - The slug for the post URL.
 * @param {string} post.client - The client name for the project.
 * @param {string} post.date - The date of the project.
 * @param {array} post.tags - An array of tags for the post.
 * @param {object} post.img - The image object for the post.
 * @param {number} index - The index of the post, used for animation delay.
 * @param {string} [size] - The size of the tile.
 * @param {string} [layout] - The layout style of the tile.
 * @example
 * // Reone Post Tile
 * <PostTileReone 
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
 *   index={0}
 * />
 * @exports PostTileReone
 */
// `layout` is taken out of the props so it isn't spread onto the link; this tile has one layout.
export default function PostTileReone({ post, layout: _layout, aspect, 'data-audio-click': clickSound, 'data-audio-hover': hoverSound, ...props }: PostTileProps) {
  const audioProps = useRouteAudio({ clickSound, hoverSound });
  useEffect(() => {
    import("../../elements/components/pf-tile");
  }, []);

  if (!post) return null;

  return (
    <pf-tile>
      <Link
        href={`/articles/${post.slug}`}
        style={{ backgroundColor: "var(--surface3)" }}
        className={`relative flex flex-col w-full h-full no-underline rounded-2xl overflow-hidden group ${aspect ? `aspect-${aspect}` : ""}`}
        onMouseEnter={audioProps.onMouseEnter}
        onClick={audioProps.onClick}
        {...props}
      >
        <div className="flex flex-col row-span-1 gap-4 justify-start p-4 w-full h-auto">
          <div className="flex justify-between w-full" style={{ color: "var(--subtext-color)" }}>
            <span className="text-xs">{post.title}</span>

            {post.tags && (
              <div className="flex gap-1">
                {post.tags.slice(0, 2).map((tag, index) => (
                  <div key={index} className="px-2 py-1 text-xs rounded-full" style={{ backgroundColor: "var(--body-background-color)" }}>
                    {tag}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 items-start w-full" style={{ color: "var(--text-color-inv)" }}>
            <div className="pf-tile__enter">
              <h2 className="text-lg font-light text-balance" style={{ color: "var(--text-color)" }}>
                {post.subtitle}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-lg opacity-50">
              {/* eslint-disable-next-line @next/next/no-img-element -- small icon; next/image has nothing to optimise */}
              <img
                src="/arrow_forward.svg"
                alt=""
                aria-hidden="true"
                width={20}
                height={20}
                className="tile-arrow z-10 w-6 h-6"
                style={{ color: "var(--accent-pri)" }}
              />
            </div>
          </div>
        </div>
        {post.img && (
          <div className="overflow-hidden flex-grow w-full" style={{ backgroundColor: "var(--accent-pri)" }}>
            <div className="pf-tile__zoom w-full h-full">
              <div className="relative z-[1] w-full h-full bg-[var(--accent-sec)]">
                <BlendImage alt={`Cover Image for ${post.title}`} src={post.img.url} />
              </div>
            </div>
          </div>
        )}
      </Link>
    </pf-tile>
  );
}
