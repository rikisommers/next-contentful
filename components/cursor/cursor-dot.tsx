import React from "react";
import { motion } from "../../utils/motion";
import { useMousePos } from "../context/mousePosContext";
import { useThemeContext } from "../context/themeContext";
import { themeColor } from "./theme-color";

const cursorClasses = () => {
  let classes = "cursor w-4 h-4 rounded-full z-[9999] fixed";

  if (typeof document !== "undefined") {
    const isMouseOverBack = document.querySelector('.c-back:hover');
    if (isMouseOverBack) {
      classes += ' back';
    }

    const isMouseOverNext = document.querySelector('.next-project:hover');
    if (isMouseOverNext) {
      classes += ' next';
    }

    const isMouseOverImg = document.querySelector('.cursor-as--post:hover');
    if (isMouseOverImg) {
      classes += ' custom-c';
    }
  }

  return classes;
};

/**
 * Animated cursor dot component with smooth spring physics
 * @component
 * @category cursor
 * 
 * A circular cursor that follows mouse movement with spring animations.
 * Features hover effects and theme-aware styling.
 * 
 * @example
 * // Basic cursor dot
 * <CursorDot />
 * 
 * @example
 * // Used in layout with theme context
 * {currentTheme.data.cursor === "dot" && <CursorDot />}
 */
const CursorDot = () => {
  const { mousePosition } = useMousePos();
  const { currentTheme } = useThemeContext();

  return (
    <motion.div
      className={cursorClasses()}
      style={{
        backgroundColor: themeColor(currentTheme.data.backgroundColor),
        color: themeColor(currentTheme.data.textColor),
      }}
      animate={{
        zIndex: 9999,
        left: `${mousePosition.x}px`,
        top: `${mousePosition.y}px`,
        opacity: 1,
      }}
      transition={{
        type: "spring",
        stiffness: 1200,
        damping: 40,
        mass: 0.5,
      }}
    />
  );
};

export default CursorDot;
