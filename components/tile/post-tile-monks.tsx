import React, { useEffect } from "react";
import BlendImage from "../image/blend-image";
import Link from "next/link";
import type { PostTileProps } from "./types";

/**
 * @component
 * @description A post tile with Monks-specific styling and layout.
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
 * @param {string} [layout] - The layout style of the tile.
 * @example
 * // Monks Post Tile
 * <PostTileMonks 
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
 *   aspect="16:9"
 *   layout="col"
 * />
 * @exports PostTileMonks
 */
export default function PostTileMonks({ post, aspect, layout }: PostTileProps) {
  useEffect(() => {
    import("../../elements/components/pf-tile");
  }, []);
  if (!post) return null;

  return (
    <pf-tile>
      <Link
        href={`/articles/${post.slug}`}
        style={{ backgroundColor: "var(--surface3)" }}
        className={`relative flex flex-col w-full h-full overflow-hidden no-underline rounded-2xl group flex-${layout} ${aspect ? `aspect-${aspect}` : ""}`}
      >
        {post.img && (
          <div className="overflow-hidden flex-grow w-full">
            <div className="pf-tile__zoom w-full h-full">
              <div className="relative z-[1] w-full h-full bg-[var(--accent-sec)]">
                <BlendImage alt={`Cover Image for ${post.title}`} src={post.img.url} />
              </div>
            </div>
          </div>
        )}
        <div className={`flex flex-col gap-4 justify-start w-full row-span-1 p-4 ${layout === "col" ? "!h-1/2" : "h-full"}`}>
          <div className="flex flex-col gap-4 items-start w-full" style={{ color: "var(--text-color-inv)" }}>
            <span className="text-xs" style={{ color: "var(--subtext-color)" }}>
              {post.title}
            </span>
            <div className="pf-tile__enter">
              <h2 className="inline-flex flow-root items-center text-xl leading-normal" style={{ color: "var(--text-color)" }}>
                <span className="font-light">{post.subtitle}</span>
                {post.client && (
                  <>
                    {" "}
                    •<span className="font-light">{post.client}</span>
                  </>
                )}
                <span className="inline-block">
                  <span
                    className="tile-nudge flex overflow-hidden relative justify-center items-center ml-2 w-6 h-6 rounded-full opacity-50"
                    style={{ backgroundColor: "var(--surface2)", transform: "translateY(8px)" }}
                  >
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
                  </span>
                </span>
              </h2>
            </div>
          </div>

          <div className="flex justify-between mt-2 w-full" style={{ color: "var(--subtext-color)" }}>
            {post.tags && (
              <div className="flex gap-1">
                {post.tags.slice(0, 2).map((tag, index) => (
                  <div key={index} className="px-2 py-1 text-xs rounded-full" style={{ backgroundColor: "var(--body-background-color)" }}>
                    {tag}
                  </div>
                ))}
              </div>
            )}

            {/* The date only when the entry has one (case study queries don't fetch it yet). */}
            {post.date && <span className="text-xs">{post.date}</span>}
          </div>
        </div>
      </Link>
    </pf-tile>
  );
}
