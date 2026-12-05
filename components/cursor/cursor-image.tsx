import React from "react";
import { motion } from "../../utils/motion";
import { useMousePos } from "../context/mousePosContext";
import { useThemeContext } from "../context/themeContext";
import BlendImage from "../image/blend-image";
import { themeColor } from "./theme-color";

interface CursorImageProps {
  /** Image to show inside the cursor (a Contentful asset). */
  img?: { title?: string | null; url?: string | null } | null;
}

/**
 * Large animated cursor image component with fade transitions
 * @component
 * @category cursor
 * 
 * A large rectangular cursor that appears on hover with smooth fade animations.
 * Designed for use in grid layouts to provide visual feedback on interactive elements.
 * 
 * @example
 * // Basic cursor image
 * <CursorImage />
 * 
 * @example
 * // Conditional rendering based on hover state
 * {showCursor && <CursorImage />}
 */
const CursorImage = ({ img }: CursorImageProps) => {
  const { mousePosition } = useMousePos();
  const { currentTheme } = useThemeContext();

  return (
    <motion.div
      className="overflow-hidden fixed pointer-events-none top-0 right-0 opacity-40  rounded-lg bg-[var(--surface1)] w-[300px] h-[300px] aspect-square"
      style={{
        color: themeColor(currentTheme.data.textColor),
      }}
      initial={{
        opacity: 0,
        scale: 0.8,
        left: `${mousePosition.x - 150}px`,
        top: `${mousePosition.y - 150}px`,
      }}
      animate={{
        zIndex: 1,
        left: `${mousePosition.x - 150}px`,
        top: `${mousePosition.y - 150}px`,
        opacity: 1,
        scale: 1,
      }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{
        type: "spring",
        stiffness: 1200,
        damping: 40,
        mass: 0.5,
        opacity: {
          duration: 0.2,
          ease: "easeInOut"
        },
        scale: {
          duration: 0.2,
          ease: "easeInOut"
        },
      }}
    >
      {img?.url && (
        <BlendImage
          alt={`Cover Image for ${img.title}`}
          src={img.url}
        />
      )}
    </motion.div>
  );
};

export default CursorImage;
