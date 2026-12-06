"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useHydrated } from "../utils/use-hydrated";
import { toPlainText } from "../utils/plain-text";

import { TextAnimLinePosUp } from "./text-anim-line-pos-up";
import { TextAnimNone } from "./text-anim-none";
import { useThemeContext } from "../context/themeContext";
import type { TextAlign } from "./types";
import type { ThemeValue } from "../../utils/themes/config/default-theme";

// Only the default (lines up) and static styles ship in the first load. The others render only
// after hydration (the server outputs plain text), so they load on demand, client-side.
const TextAnimLinear = dynamic(() => import("./text-anim-linear").then((mod) => mod.TextAnimLinear), { ssr: false });
const TextAnimRandom = dynamic(() => import("./text-anim-random").then((mod) => mod.TextAnimRandom), { ssr: false });
const TextAnimBlur = dynamic(() => import("./text-anim-blur").then((mod) => mod.TextAnimBlur), { ssr: false });
const TextAnimLineFadeInUp = dynamic(() => import("./text-anim-line-fade-in-up").then((mod) => mod.TextAnimLineFadeInUp), { ssr: false });
const TextAnimWordMask = dynamic(() => import("./text-anim-word-mask").then((mod) => mod.TextAnimWordMask), { ssr: false });
const TextAnimCode = dynamic(() => import("./text-anim-code").then((mod) => mod.TextAnimCode), { ssr: false });
const TextAnimFigma = dynamic(() => import("./text-anim-figma").then((mod) => mod.TextAnimFigma), { ssr: false });
const TextAnimNavigators = dynamic(() => import("./text-anim-navigators").then((mod) => mod.TextAnimNavigators), { ssr: false });
const TextAnimWordPosUp = dynamic(() => import("./text-anim-word-pos-up").then((mod) => mod.TextAnimWordPosUp), { ssr: false });

const HighlightStyle = {
  NONE: "none",
  TEXT: "text",
  BACKGROUND: "background",
  HIGHLIGHT: "highlight",
  UNDERLINE: "underline",
} as const;

//TODO: This needs to be defined once somwhere and imported to themeEditor and here
const AnimStyle = {
  NONE: "none",
  FIGMA: "figma",
  LINESUP: "linesup",
  LINEPOSUP: "lineposup",
  LINEFADEINUP: "linefadeinup",
  CHARFADE: "charfade",
  CHARBLUR: "charblur",
  CHARRANDOM: "charrandom",
  CHARCODE: "charcode",
  WORDMASK: "wordmask",
  NAVIGATORS: "navigators",
  WORDSUP: "wordsup",
} as const;

// none: "none",
// linesfadeup:'fadeup',
// linesmoveup:'fadeup',
// charsfadein:'fadechars',
// charsblurin: 'blurchars',

const AnimTextOrder = {
  ONE: 0,
  TWO: 0.3,
  THREE: 0.6,
  FOUR: 0.9,
  FIVE: 1.2,
} as const;

interface AnimatedTextProps {
  /** Animation style (an AnimStyle value from the theme) */
  type?: ThemeValue;
  /** Text to animate */
  content?: string | null;
  /** Start delay in seconds (see AnimTextOrder) */
  delay?: number;
  /** Text alignment from the theme */
  align?: TextAlign;
}

/**
 * Renders theme-driven animated text. The server outputs the plain sentence;
 * the animation takes over after hydration.
 */
const AnimatedText = ({ type, content, delay, align }: AnimatedTextProps) => {
  //    return getAnimatedComponent(content, delay);
  const { currentTheme } = useThemeContext();
  const highlight2 = currentTheme.data.textHighlight;


  const mounted = useHydrated();

  if (!content) return null;

  const renderAnimated = () => {
    switch (type) {
        case AnimStyle.NAVIGATORS:
          return <TextAnimNavigators content={content} highlight={highlight2} align={align} />
        case AnimStyle.FIGMA:
          return <TextAnimFigma content={content} highlight={highlight2} />;
        case AnimStyle.NONE:
          return <TextAnimNone content={content} highlight={highlight2} />;
        case AnimStyle.WORDSUP:
          return (
            <TextAnimWordPosUp
              content={content}
              delay={delay}
            />
          );
        case AnimStyle.LINESUP:
          return (
            <TextAnimLinePosUp
              content={content}
              delay={delay}
              highlight={highlight2}
              animateWhenInView={true}
              repeatWhenInView={true}
            />
          );
        case AnimStyle.WORDMASK:
          return (
            <TextAnimWordMask
              content={content}
              delay={delay}
              highlight={highlight2}
            />
          );
        case AnimStyle.LINEFADEINUP:
          return (
            <TextAnimLineFadeInUp
              delay={delay}
              highlight={highlight2}
              content={content}
            />
          );
        case AnimStyle.CHARFADE:
          return (
            <TextAnimLinear
              delay={delay}
              highlight={highlight2}
              content={content}
            />
          );
        case AnimStyle.CHARBLUR:
          return (
            <TextAnimBlur
              delay={delay}
              highlight={highlight2}
              content={content}
            />
          );

        case AnimStyle.CHARRANDOM:
          return <TextAnimRandom content={content} />;
        case AnimStyle.CHARCODE:
          return <TextAnimCode content={content} />;
        default:
          return (
            <TextAnimLinePosUp
              content={content}
              delay={delay}
              highlight={highlight2}
            />
          );
      }
  };

  // Static text needs no special handling.
  if (type === AnimStyle.NONE) return renderAnimated();

  // Animations split text into per-word/per-letter spans with no real spaces, which
  // reads as "Re se arch" to crawlers and screen readers. The server (and the first
  // client render) outputs the plain sentence instead, invisible like the animation's
  // starting state so layout is reserved; after hydration the animation takes over,
  // with the plain sentence kept for assistive tech.
  const plain = toPlainText(content);
  if (!mounted) {
    return <span style={{ opacity: 0 }}>{plain}</span>;
  }
  return (
    <>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">{renderAnimated()}</span>
    </>
  );
};

export default AnimatedText;
export { AnimStyle, HighlightStyle, AnimTextOrder };
