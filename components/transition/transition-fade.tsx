"use client";

import React from "react";
import { motion, LayoutGroup } from "../../utils/motion";
import { useThemeContext } from "../context/themeContext";
import { easing } from "../../lib/tokens/motion";

const Overlay = ({ backgroundColor }: { backgroundColor?: string }) => (
  <motion.div
    className="fixed top-0 left-0 z-40 w-full h-full pointer-events-none"
    data-page-transition="fade"
    style={{ backgroundColor }}
    initial={{ opacity: 1 }}
    animate={{ opacity: 0 }}
    exit={{ opacity: 1, transition: { ease: easing.outCubic, duration: 0.15 } }}
    transition={{ ease: easing.outCubic, duration: 0.3, delay: 0 }}
  />
);

interface TransitionFadeProps {
  children?: React.ReactNode;
}

const TransitionFade = ({ children }: TransitionFadeProps) => {
  const { currentTheme } = useThemeContext();
  const backgroundColor = currentTheme.data.backgroundColor;

  return (
    <LayoutGroup>
      <Overlay backgroundColor={typeof backgroundColor === "string" ? backgroundColor : undefined} />
      {children}
    </LayoutGroup>
  );
};

export default TransitionFade;
