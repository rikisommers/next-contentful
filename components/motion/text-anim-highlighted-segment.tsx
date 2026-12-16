"use client";
import React from "react";
import { useThemeContext } from '../context/themeContext';
import { processItalicText } from "../utils/text-processing";
import { motion } from "../../utils/motion";
import type { TextAnimProps } from "./types";

interface HighlightedSegmentProps {
    /** Emphasised text; may contain `*italic*` parts. */
    segment: string;
    highlight?: TextAnimProps["highlight"];
}

/** Renders an emphasised (`__text__`) segment in the given highlight style. */
export const HighlightedSegment = ({ segment, highlight }: HighlightedSegmentProps) => {
    const { currentTheme } = useThemeContext();
    
    // Get colors from theme
    const surface1 = String(currentTheme?.data?.surface1 || '#f1f1f1');
    const surface2 = String(currentTheme?.data?.surface2 || '#e1e1e1');
    const gradientAngle = String(currentTheme?.data?.gradientAngle || '145deg');
    
    // Process the segment for italic text using the shared utility function
    const { hasItalic } = processItalicText(segment);

    // Get the appropriate style based on highlight type
    const getHighlightStyle = (): React.CSSProperties => {
      // Standard highlight styles
      switch (highlight) {
        case 'text':
          return { color: 'var(--text-accent)' };
        case 'background':
          return { backgroundColor: 'var(--surface1)' ,color: 'var(--text-accent)' };
          case 'tabloid':
            return { backgroundColor: 'var(--accent-sec)',color: 'var(--text-accent)' };
        case 'underline':
          return { textDecoration: 'underline', textDecorationColor: 'var(--accent-pri)' };
        case 'highlight':
          return { backgroundColor: 'var(--accent-sec)', color: 'var(--text-color)', filter: 'blur(20px)' };
        case 'gradient':
          // The words filled with the theme's gradient (colours and angle from getThemeCssVars).
          return {
            backgroundImage: 'linear-gradient(var(--text-highlight-grad-angle, 90deg), var(--text-highlight-grad-start, var(--accent-pri)), var(--text-highlight-grad-end, var(--text-accent)))',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            color: 'transparent',
          };
        case 'figma':
          return { backgroundColor: 'var(--surface1)' };
        case 'figma-neumorphic':
            return {
              background: `linear-gradient(${gradientAngle}, ${surface1}, ${surface2})`,
              position: 'relative',
              boxShadow: `7px 7px 14px ${String(currentTheme?.data?.bodyBackgroundColor || '#ffffff')}, 
                          -7px -7px 14px ${String(currentTheme?.data?.textHighlightOutlineNeumorphicEndColor || '#000000')}`
            };
        default:
          return { backgroundColor: 'var(--surface1)' };
      }
    };

 

    // Get the computed style
    const style = getHighlightStyle();
  
    const renderSegmentContent = (contentNodes: React.ReactNode) => {
      switch (highlight) {
        case 'gradient':
          return (
            <span className="inline-flex relative py-0">
              {/* Clipped to the glyphs; a little bottom padding keeps descenders inside the fill. */}
              <span className="z-10 px-3 pb-[0.08em]" style={style}>{contentNodes}</span>
            </span>
          );
        case 'underline':
          return (
            <span className="inline-flex relative py-0">
              <span className="z-10 px-3" style={style}>{contentNodes}</span>
            </span>
          );
        case 'background':
          return (
            <span className="inline-flex relative py-0">
              <span style={{ color: 'var(--text-accent)' }} className="z-10 px-3">{contentNodes}</span>
              <span 
                className="absolute z-0 w-full h-[80%] top-[10%] rounded-xl"
                style={style}
              />
            </span>
          );
        case 'tabloid':
          return (
            <span className="inline-flex relative py-0">
              <motion.span 
                id="tabloid-highlight"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.5 }}  
                className="absolute z-0 w-full h-[80%] top-[10%] rounded-xs"
                style={style}
              />
              <span className="relative z-10 px-3" style={{ color: 'var(--text-accent)' }}>{contentNodes}</span>
            </span>
          );
        case 'figma':
          return (
            <span className="inline-flex relative py-0">
              <span className="z-10 px-3" style={{ color: 'var(--text-accent)' }}>{contentNodes}</span>
              <span 
                className="absolute z-0 w-full h-[90%] top-[5%] rounded-lg"
                style={{
                  ...style,
                  opacity: 0.2,
                  transform: 'skew(-12deg)',
                }}
              />
            </span>
          );
        default:
          return (
            <span className="inline-flex relative py-0">
              <span className="z-10 px-3" style={{ ...style }}>{contentNodes}</span>
            </span>
          );
      }
    };

    const contentWithItalics = hasItalic
      ? segment.split(/(\*[^*]+\*)/g).map((part, partIndex) => {
          if (part.startsWith('*') && part.endsWith('*')) {
            const italicText = part.substring(1, part.length - 1);
            return (
              <span key={`italic-${partIndex}`} className="italic">
                {italicText}
              </span>
            );
          }
          return part;
        })
      : segment;

    return renderSegmentContent(contentWithItalics);
};
