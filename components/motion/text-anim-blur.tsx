"use client";

import React, { useEffect, useState } from "react";
import { motion } from "../../utils/motion";
import { processTextWithBoldAndLineBreaks } from "../utils/text-processing";
import type { Variants } from "motion/react";
import type { TextAnimProps } from "./types";

type SetTriggered = (triggered: boolean) => void;

interface TextAnimBlurProps extends TextAnimProps {
  /** What triggers the animation: "hover", "inview" or "custom". */
  trigger?: "hover" | "inview" | "custom";
  /** Subscribes to a custom trigger; may return an unsubscribe function. */
  onTrigger?: (setTriggered: SetTriggered) => void | (() => void);
}

/**
 * @component
 * @description Text that animates with a blur effect.
 * @category animations
 * @param {string} content - The text content to animate. Supports markdown-like syntax for bold and italics.
 * @param {number} [delay=0] - The delay in seconds before the animation starts.
 * @param {string} [highlight=background] - The highlight style to apply to emphasized text.
 * @param {string} [trigger=hover] - What triggers the animation: 'hover', 'inview', or 'custom'.
 * @param {Function} [onTrigger] - Custom function to trigger the animation (only used when trigger='custom').
 * @example
 * // Blur Text Animation
 * <TextAnimBlur 
 *   content="Research ![logo](//images.ctfassets.net/4v0tb3n9jpvc/wsC8KQ6aNnu16eiHY37Uc/4ca8fe7f81ce8a6670039e76976e6492/star.svg) __design__"
 *   delay={0}
 *   highlight="background"
 * />
 */
export const TextAnimBlur = ({
  content = '',
  delay = 0,
  trigger = "hover",
  onTrigger,
}: TextAnimBlurProps) => {
  const [isTriggered, setIsTriggered] = useState(true);
  
  const characterVariants: Variants = {
    hidden: { 
      opacity: 0, 
      filter: "blur(10px)",
      scale: 0.5 
    },
    visible: (custom: number) => ({
      opacity: 1,
      filter: "blur(0px)",
      scale: 1,
      transition: {
        delay: custom * 0.02,
        duration: 0.5,
      },
    }),
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: delay,
      },
    },
  };

  // Handle hover trigger
  const handleMouseEnter = () => {
    if (trigger === "hover") {
      setIsTriggered(true);
    }
  };

  // Handle custom trigger
  useEffect(() => {
    if (trigger === "custom" && onTrigger) {
      const unsubscribe = onTrigger(setIsTriggered);
      return () => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
      };
    }
  }, [trigger, onTrigger]);

  const renderCharacter = (char: string, index: number) => (
    <motion.span
      key={index}
      custom={index}
      variants={characterVariants}
      initial="hidden"
      animate={isTriggered ? "visible" : "hidden"}
    >
      {char}
    </motion.span>
  );

  const renderColoredText = (text: string, index: number) => {
    let charIndex = index;
    return (
      <motion.span
        style={{
          color: 'var(--text-accent)',
        }}
        key={index}
      >
        {text.split('').map((char) => {
          const renderedChar = renderCharacter(char, charIndex);
          charIndex++;
          return renderedChar;
        })}
      </motion.span>
    );
  };

  const renderTextWithBoldAndLineBreaks = (text: string) => {
    if (!text || typeof text !== 'string') {
      return null;
    }
    
    const boldSegments = processTextWithBoldAndLineBreaks(text);
    let globalCharIndex = 0;
    
    return boldSegments.map((segmentData, index) => {
      const segment = segmentData.content;
      const isBold = segmentData.isBold;
      
      if (isBold) {
        // Bold text with highlighting - each character animates individually
        const coloredText = renderColoredText(segment, globalCharIndex);
        globalCharIndex += segment.length;
        return coloredText;
      } else {
        // Regular text - each character animates individually
        const lines = segment.split("\\n");
        return lines.map((line, lineIndex) => (
          <motion.span
            className={lineIndex === 0 ? "inline" : "block"}
            key={`${index}-${lineIndex}`}
            style={{
              color: 'var(--heading-color)',
            }}
          >
            {line.split('').map((char) => {
              const renderedChar = renderCharacter(char, globalCharIndex);
              globalCharIndex++;
              return renderedChar;
            })}
          </motion.span>
        ));
      }
    });
  };
  
  // If no content, return null
  if (!content || typeof content !== 'string') {
    return null;
  }
  
  return (
    <motion.span
      initial="hidden"
      animate={isTriggered ? "visible" : "hidden"}
      variants={containerVariants}
      style={{
        color: 'var(--heading-color)',
      }}
      onMouseEnter={handleMouseEnter}
    >
      {renderTextWithBoldAndLineBreaks(content)}
    </motion.span>
  );
};
