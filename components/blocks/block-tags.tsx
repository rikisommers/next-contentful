import React from "react";
import { useThemeContext } from "../context/themeContext";
import { motion } from "../../utils/motion";

/**
 * Tag filter navigation component that displays a row of selectable tag buttons
 * with animated active indicator. Used to filter articles or content by tag.
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {string[]} props.data - Array of tag strings to display as filter buttons
 * @param {string|null} props.selected - Currently selected tag, or null for "All"
 * @param {Function} props.handleTagClick - Callback fired when a tag is clicked, receives the tag string or null
 * @example
 * // Tag filter with a selection
 * <BlockTags
 *   data={["React", "Design", "JavaScript"]}
 *   selected="React"
 *   handleTagClick={(tag) => console.log("Selected:", tag)}
 * />
 * @example
 * // Tag filter with no selection (shows "All" as active)
 * <BlockTags
 *   data={["Frontend", "Backend", "DevOps"]}
 *   selected={null}
 *   handleTagClick={(tag) => setSelectedTag(tag)}
 * />
 */
interface BlockTagsProps {
  data: (string | null)[];
  selected?: string | null;
  handleTagClick: (tag: string | null) => void;
}

const DEFAULT_STYLE = {
  backgroundColor: "transparent",
  borderColor: "transparent",
  color: "var(--subtext-color)",
};

const ACTIVE_STYLE = {
  backgroundColor: "transparent",
  color: "var(--accent-pri)",
};

export const BlockTags = ({ data, selected = null, handleTagClick }: BlockTagsProps) => {
  const { currentTheme } = useThemeContext();

  return (
    <nav className="flex relative flex-wrap gap-1 ">
    {[null, ...data.filter((tag): tag is string => tag !== null)].map((tag, index) => (
      <motion.button
        key={index}
        className="flex relative z-50 items-center px-3 py-2 text-xs  rounded-md transition-colors cursor-pointer"
        style={selected === tag ? ACTIVE_STYLE : DEFAULT_STYLE}
        onClick={() => handleTagClick(tag)}
        layout
      >
        {selected === tag && (
          <motion.div
            layoutId="indicatorTag2"
            className="absolute top-0 left-0 w-full h-full rounded-md border border-solid"
            style={{ borderColor: String(currentTheme.data.accentPri ?? "var(--accent-pri)") }}
          />
        )}
        {tag === null ? "All" : tag}
      </motion.button>
    ))}
  </nav>
  );
};

export default BlockTags;
