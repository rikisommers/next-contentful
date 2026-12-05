"use client";

import React from "react";
import { motion } from "../../utils/motion";
import { processTextWithBoldAndLineBreaks } from "../utils/text-processing";
import type { TextAnimProps } from "./types";

// Global animation configuration variables
const ANIMATION_CONFIG = {
  // Character animation settings
  CHAR_DELAY_MAX: 0.8, // Maximum random delay for characters (in seconds)
  CHAR_DURATION: 0.3,  // Duration of character animation (in seconds)
  
  // Image animation settings
  IMG_DELAY_MAX: 0.8,  // Maximum random delay for images (in seconds)
  IMG_DURATION: 0.2,   // Duration of image animation (in seconds)
  
  // Container animation settings
  CONTAINER_DURATION: 0.3, // Duration of container animation (in seconds)
};

/** Deterministic value in [0, 1) from a string, so delays look random but stay stable. */
const pseudoRandom = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

/**
 * @component
 * @description Text that animates with random character effects.
 * @category animations
 * @param {string} content - The text content to animate.
 * @example
 * // Random Text Animation
 * <TextAnimRandom 
 *   content="Research ![logo](//images.ctfassets.net/4v0tb3n9jpvc/wsC8KQ6aNnu16eiHY37Uc/4ca8fe7f81ce8a6670039e76976e6492/star.svg) __design__"
 * />
 */
export const TextAnimRandom = ({ content }: Pick<TextAnimProps, "content">) => {

  const renderCharacter = (char: string, index: number | string) => {
    const delay = pseudoRandom(`${index}${char}`) * ANIMATION_CONFIG.CHAR_DELAY_MAX;

    return (
      <motion.span
        key={index}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: ANIMATION_CONFIG.CHAR_DURATION, delay }}
      >
        {char}
      </motion.span>
    );
  };

  const renderColoredText = (text: string, index: number) => {
    // Check for italic text within bold segments
    const italicParts = text.split(/(\*[^*]+\*)/g);
    
    if (italicParts.length > 1) {
      return (
        <motion.span
          style={{
            color: 'var(--text-accent)',
          }}
          key={index}
        >
          {italicParts.map((part, partIndex) => {
            if (part.startsWith('*') && part.endsWith('*')) {
              // Remove asterisks and render as italic
              const italicText = part.substring(1, part.length - 1);
              return (
                <motion.span
                  style={{
                    fontStyle: 'italic',
                  }}
                  key={`italic-${index}-${partIndex}`}
                >
                  {italicText.split('').map(renderCharacter)}
                </motion.span>
              );
            } else {
              // Render as normal bold text
              return part.split('').map((char, charIndex) => 
                renderCharacter(char, `${index}-${partIndex}-${charIndex}`)
              );
            }
          })}
        </motion.span>
      );
    }
    
    // No italic text found, render as normal bold text
    return (
      <motion.span
        style={{
          color: 'var(--text-accent)',
        }}
        key={index}
      >
        {text.split('').map(renderCharacter)}
      </motion.span>
    );
  };

  const renderItalicText = (text: string, index: string) => (
    <motion.span
      style={{
        fontStyle: 'italic',
      }}
      key={`italic-${index}`}
    >
      {text.split('').map(renderCharacter)}
    </motion.span>
  );


  const renderTextWithBoldAndLineBreaks = (text: string | null | undefined) => {
    if (text) {
      const boldSegments = processTextWithBoldAndLineBreaks(text);
      return boldSegments.map((segmentData, index) => {
        const segment = segmentData.content;
        const isBold = segmentData.isBold;
        if (!isBold) {
          const lines = segment.split("\n");
          return lines.map((line, lineIndex) => {
            // Check for image markdown syntax
            const imageMatch = line.match(/!\[[^\]]*\]\((.*?)\)/);
            
            if (imageMatch) {
              // Remove image rendering logic
              const beforeImage = line.substring(0, imageMatch.index).trim();
              const afterImage = line.substring((imageMatch.index ?? 0) + imageMatch[0].length).trim();
              
              return (
                <motion.span
                  className={lineIndex === 0 ? "inline" : "block"}
                  key={`${index}-${lineIndex}`}
                >
                  {beforeImage && beforeImage.split('').map(renderCharacter)}
                  {afterImage && afterImage.split('').map(renderCharacter)}
                </motion.span>
              );
            }
            
            // Check for italic text (text enclosed in asterisks)
            const italicParts = line.split(/(\*[^*]+\*)/g);
            
            if (italicParts.length > 1) {
              return (
                <motion.span
                  className={lineIndex === 0 ? "inline" : "block"}
                  key={`${index}-${lineIndex}`}
                >
                  {italicParts.map((part, partIndex) => {
                    if (part.startsWith('*') && part.endsWith('*')) {
                      // Remove asterisks and render as italic
                      const italicText = part.substring(1, part.length - 1);
                      return renderItalicText(italicText, `${index}-${lineIndex}-${partIndex}`);
                    } else {
                      // Render as normal text
                      return part.split('').map((char, charIndex) => 
                        renderCharacter(char, `${index}-${lineIndex}-${partIndex}-${charIndex}`)
                      );
                    }
                  })}
                </motion.span>
              );
            }
            
            return (
              <motion.span
                className={lineIndex === 0 ? "inline" : "block"}
                key={`${index}-${lineIndex}`}
              >
                {line.split('').map(renderCharacter)}
              </motion.span>
            );
          });
        } else {
          return renderColoredText(segment, index);
        }
      });
    }
  };

  return (
    <motion.span
      className="relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: ANIMATION_CONFIG.CONTAINER_DURATION }}
      style={{
        color:  'var(--heading-color)',
      }}
     
    >
      {renderTextWithBoldAndLineBreaks(content)}
 
    </motion.span>
  );
}